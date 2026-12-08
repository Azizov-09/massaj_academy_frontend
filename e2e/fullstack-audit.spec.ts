import { test, expect, type Page, type Browser } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { paceLogin } from './support/login-budget';

type Account = { id: string; name: string; phone: string; password: string };
type Demo = {
  admin: Account;
  users: Account[];
  categories: { id: string; title: string }[];
  lessons: { id: string; title: string; categoryId: string }[];
};
const credentialPath = resolve('../backend/tmp/runtime/demo-credentials.json');
const demo = JSON.parse(readFileSync(credentialPath, 'utf8')) as Demo;
const API = 'http://localhost:3000/api/v1';
const screenshots = resolve('docs/qa/screenshots');
const widths = [360, 390, 414, 768, 1024, 1280, 1440, 1920];
const normalErrors: {
  type: string;
  path?: string;
  status?: number;
  context?: string;
  text?: string;
}[] = [];
const negativeResponses: { path: string; status: number }[] = [];
let screenshotCount = 0;
mkdirSync(screenshots, { recursive: true });

function observe(page: Page) {
  const state = { negative: false };
  const context = test.info().title;
  page.on('pageerror', () => normalErrors.push({ type: 'pageerror' }));
  page.on('console', (message) => {
    if (message.type() === 'error' && !state.negative)
      normalErrors.push({
        type: 'console.error',
        context,
        text: message
          .text()
          .replace(/https?:\/\/\S+/g, '[redacted-url]')
          .slice(0, 200),
      });
  });
  page.on('response', (response) => {
    if (response.status() < 400) return;
    const event = { path: new URL(response.url()).pathname, status: response.status() };
    if (state.negative) negativeResponses.push(event);
    else normalErrors.push({ type: 'http', context, ...event });
  });
  return state;
}
async function login(page: Page, user: Account, negative = false) {
  await paceLogin();
  await page.goto('/login');
  await page.getByLabel('Telefon raqami', { exact: true }).fill(user.phone);
  await page.getByLabel('Parol', { exact: true }).fill(user.password);
  const response = page.waitForResponse((r) => r.url() === API + '/auth/login');
  await page.getByRole('button', { name: 'Kirish', exact: true }).click();
  expect((await response).status()).toBe(negative ? 401 : 200);
  if (!negative)
    await expect(page).toHaveURL(
      user.name === 'DEMO_ADMIN' ? /\/admin\/dashboard$/ : /\/learning$/,
    );
}
async function snapshot(page: Page, name: string) {
  await page.waitForLoadState('networkidle');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1))
    .toBe(true);
  await page.screenshot({ path: resolve(screenshots, name + '.png'), fullPage: true });
  screenshotCount++;
}
async function contextPage(browser: Browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  const state = observe(page);
  return { context, page, state };
}

test.describe.serial('V6 independent real full-stack audit', () => {
  test.setTimeout(240000);
  test.afterAll(() => {
    mkdirSync('tmp/qa', { recursive: true });
    writeFileSync(
      'tmp/qa/v6-browser-evidence.json',
      JSON.stringify({ screenshots: screenshotCount, normalErrors, negativeResponses }, null, 2),
    );
  });

  test('admin pages, server filters, deep links and eight responsive widths', async ({
    browser,
  }) => {
    const { context, page } = await contextPage(browser);
    try {
      await login(page, demo.admin);
      const routes = [
        ['dashboard', '/admin/dashboard'],
        ['users', '/admin/users'],
        ['categories', '/admin/categories'],
        ['category', '/admin/categories/' + demo.categories[0]!.id],
        ['permissions', '/admin/users/' + demo.users[1]!.id + '/access'],
        ['settings', '/admin/settings'],
      ];
      for (const [name, route] of routes) {
        await page.goto(route!);
        await expect(page.locator('main')).toBeVisible();
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await snapshot(page, `admin-${name}-${width}`);
        }
      }
      await page.goto('/admin/users');
      const filtered = page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname.endsWith('/admin/users') &&
          new URL(r.url()).searchParams.get('status') === 'BLOCKED',
      );
      await page.getByRole('button', { name: 'Bloklangan', exact: true }).click();
      const result = await filtered;
      expect(result.status()).toBe(200);
      const data = (await result.json()) as { data: { status: string }[]; meta: { total: number } };
      expect(data.meta.total).toBeGreaterThan(0);
      expect(data.data.every((user) => user.status === 'BLOCKED')).toBe(true);
      await page.reload();
      await expect(page).toHaveURL(/\/admin\/users$/);
    } finally {
      await context.close();
    }
  });

  const scenarios = [
    ['DEMO_USER_ALL', 6],
    ['DEMO_USER_CATEGORY', 1],
    ['DEMO_USER_LESSON', 1],
    ['DEMO_USER_EMPTY', 0],
    ['DEMO_USER_MULTIPLE', 2],
    ['DEMO_USER_MIXED', 2],
    ['DEMO_USER_BLOCKED', -1],
    ['DEMO_USER_ARCHIVED', -1],
  ] as const;
  for (const [name, expected] of scenarios)
    test(`${name} receives only its real learning selection`, async ({ browser }) => {
      const user = demo.users.find((item) => item.name === name)!;
      const { context, page, state } = await contextPage(browser);
      try {
        state.negative = expected < 0;
        await login(page, user, expected < 0);
        if (expected < 0) {
          await expect(page).toHaveURL(/\/login$/);
          return;
        }
        const rows = await page.evaluate(async () => {
          // Same origin browser transport; token remains confined to this page's JavaScript memory.
          const modulePath = '/src/shared/api/http-client.ts';
          const client = await import(modulePath);
          return (await client.httpClient.get('/learning/categories', {
            query: { limit: 100 },
          })) as { id: string }[];
        });
        const owned = rows.filter((row) => demo.categories.some((c) => c.id === row.id));
        expect(owned).toHaveLength(expected);
        if (name !== 'DEMO_USER_ALL') expect(rows).toHaveLength(expected);
        if (expected === 0)
          await expect(
            page.getByText('Biriktirilgan darsliklar mavjud emas', { exact: true }),
          ).toBeVisible();
        if (name === 'DEMO_USER_ALL') {
          for (const [key, route] of [
            ['home', '/learning'],
            ['category', '/learning/categories/' + demo.categories[0]!.id],
            ['player', '/learning/lessons/' + demo.lessons[0]!.id],
            ['profile', '/profile'],
          ]) {
            await page.goto(route!);
            for (const width of widths) {
              await page.setViewportSize({ width, height: 900 });
              await snapshot(page, `learning-${key}-${width}`);
            }
            if (key === 'player') {
              const video = page.locator('video');
              await expect
                .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
                .toBeGreaterThanOrEqual(2);
              await page.getByRole('button', { name: 'Ijro etish', exact: true }).click();
              await expect
                .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
                .toBeGreaterThan(1);
              await video.evaluate((v: HTMLVideoElement) => v.pause());
            }
          }
        }
      } finally {
        await context.close();
      }
    });

  test('two tabs rotate sessions concurrently and propagate logout', async ({ browser }) => {
    const { context, page } = await contextPage(browser);
    try {
      await login(page, demo.users[0]!);
      const second = await context.newPage();
      observe(second);
      await second.goto('/learning');
      await expect(second).toHaveURL(/\/learning$/);
      await expect(second.getByText(demo.categories[0]!.title, { exact: true })).toBeVisible();
      await Promise.all([page.reload(), second.reload()]);
      await expect(page.getByText(demo.categories[0]!.title, { exact: true })).toBeVisible();
      await expect(second.getByText(demo.categories[0]!.title, { exact: true })).toBeVisible();
      await page.getByRole('button', { name: 'Chiqish', exact: true }).click();
      await expect(page).toHaveURL(/\/login$/);
      await expect(second).toHaveURL(/\/login$/);
    } finally {
      await context.close();
    }
  });

  test('isolated demo ADMIN changes password through UI and logs in again', async ({ browser }) => {
    const { context, page } = await contextPage(browser);
    const nextPassword = randomBytes(30).toString('base64url') + 'Aa1!';
    try {
      await login(page, demo.admin);
      await page.goto('/admin/settings');
      await page.locator('#settings-current-password').fill(demo.admin.password);
      await page.locator('#settings-new-password').fill(nextPassword);
      await page.locator('#settings-confirm-password').fill(nextPassword);
      const changed = page.waitForResponse(
        (r) => r.url().endsWith('/auth/change-password') && r.request().method() === 'PATCH',
      );
      await page
        .locator('form')
        .filter({ has: page.locator('#settings-current-password') })
        .getByRole('button', { name: 'Saqlash', exact: true })
        .click();
      expect((await changed).status()).toBe(200);
      // Update the ignored recovery file immediately after server success. Seeder never resets passwords.
      demo.admin.password = nextPassword;
      const manifest = JSON.parse(readFileSync(credentialPath, 'utf8')) as Demo;
      manifest.admin.password = nextPassword;
      writeFileSync(credentialPath, JSON.stringify(manifest, null, 2) + '\n');
      await expect(page).toHaveURL(/\/login$/);
      await login(page, demo.admin);
    } finally {
      await context.close();
    }
  });
  test('normal console and network requests contain no unexplained failures', () => {
    expect(normalErrors).toEqual([]);
  });
});
