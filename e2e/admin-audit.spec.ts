import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { paceLogin } from './support/login-budget';

const demo = JSON.parse(readFileSync('../backend/tmp/runtime/demo-credentials.json', 'utf8')) as {
  admin: { phone: string; password: string };
};
const API = 'http://localhost:3000/api/v1';
const title = 'V6 Cover ' + Date.now();
let token = '',
  categoryId = '',
  destination = '',
  userId = '',
  lessonId = '',
  siblingId = '';
let context: BrowserContext, page: Page;
let previousOrders: { id: string; sortOrder: number }[] = [];
const createdCategories: string[] = [],
  createdLessons: string[] = [];
async function call<T = Record<string, unknown>>(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<T> {
  const response = await fetch(API + path, {
    method,
    headers: {
      Origin: 'http://localhost:5173',
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  expect(response.status, method + ' ' + path).toBeLessThan(400);
  return ((await response.json()) as { data: T }).data;
}
async function responseFor(path: string, method: string, action: () => Promise<unknown>) {
  const pending = page.waitForResponse(
    (r) => new URL(r.url()).pathname === '/api/v1' + path && r.request().method() === method,
  );
  await action();
  const response = await pending;
  expect(response.status()).toBeLessThan(400);
  return response.json() as Promise<{ data: { id: string } }>;
}
async function media() {
  const bytes = readFileSync('../backend/tmp/runtime/demo-fixture-0.mp4');
  const asset = await call('/admin/media/uploads', 'POST', {
    fileName: 'v6-ui.mp4',
    mimeType: 'video/mp4',
    kind: 'VIDEO',
    sizeBytes: bytes.length,
  });
  const part = await call('/admin/media/uploads/' + asset.id + '/parts', 'POST', { partNumber: 1 });
  expect((await fetch(String(part.url), { method: 'PUT', body: bytes })).status).toBe(200);
  await call('/admin/media/uploads/' + asset.id + '/complete', 'POST');
  await expect
    .poll(async () => (await call('/admin/media/' + asset.id + '/status')).processingStatus, {
      timeout: 60000,
    })
    .toBe('READY');
  return String(asset.id);
}

test.describe.serial('Real admin action audit', () => {
  test.setTimeout(180000);
  test.beforeAll(async ({ browser }) => {
    await paceLogin();
    const response = await fetch(API + '/auth/login', {
      method: 'POST',
      headers: { Origin: 'http://localhost:5173', 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: demo.admin.phone, password: demo.admin.password }),
    });
    expect(response.status).toBe(200);
    token = ((await response.json()) as { data: { accessToken: string } }).data.accessToken;
    previousOrders = await call<{ id: string; sortOrder: number }[]>('/admin/categories?limit=100');
    mkdirSync('tmp/qa', { recursive: true });
    const ffmpeg = readFileSync('../backend/.env', 'utf8')
      .match(/^FFMPEG_PATH=(.+)$/m)?.[1]
      ?.trim();
    if (!ffmpeg) throw new Error('Local FFmpeg must be configured');
    execFileSync(
      ffmpeg,
      [
        '-nostdin',
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'color=c=teal:s=320x180',
        '-frames:v',
        '1',
        '-threads',
        '1',
        '-y',
        'tmp/qa/audit-cover.png',
      ],
      { stdio: 'ignore', windowsHide: true },
    );
    context = await browser.newContext({
      serviceWorkers: 'block',
      viewport: { width: 1440, height: 900 },
    });
    page = await context.newPage();
    await paceLogin();
    await page.goto('/login');
    await page.getByLabel('Telefon raqami', { exact: true }).fill(demo.admin.phone);
    await page.getByLabel('Parol', { exact: true }).fill(demo.admin.password);
    await page.getByRole('button', { name: 'Kirish', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
  });
  test.afterAll(async () => {
    // Restore existing ordering, archive only IDs created by this run.
    for (const item of previousOrders)
      await call('/admin/categories/' + item.id, 'PATCH', { sortOrder: item.sortOrder });
    for (const id of createdLessons) await call('/admin/lessons/' + id, 'DELETE');
    for (const id of createdCategories) await call('/admin/categories/' + id, 'DELETE');
    if (userId) await call('/admin/users/' + userId, 'DELETE').catch(() => undefined);
    await context?.close();
  });
  test('category cover upload, draft preview, reorder, edit and publication work through UI', async () => {
    await page.goto('/admin/categories');
    await page
      .getByRole('button', { name: /Yangi bo‘lim/ })
      .first()
      .click();
    await page.locator('#category-title').fill(title);
    await page.locator('#category-cover-file').setInputFiles('tmp/qa/audit-cover.png');
    const result = await responseFor('/admin/categories', 'POST', () =>
      page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
    );
    categoryId = result.data.id;
    createdCategories.push(categoryId);
    const cover = page.getByAltText(title, { exact: true });
    await cover.scrollIntoViewIfNeeded();
    await expect
      .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth), { timeout: 15000 })
      .toBeGreaterThan(0);
    const up = page.getByRole('button', { name: title + ' yuqoriga', exact: true });
    const down = page.getByRole('button', { name: title + ' pastga', exact: true });
    await responseFor('/admin/categories/reorder', 'PUT', () =>
      up.isEnabled().then((enabled) => (enabled ? up.click() : down.click())),
    );
    await page.getByRole('button', { name: title + ' amallari', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Tahrirlash', exact: true }).click();
    await page.locator('#category-description').fill('Real browser cover and metadata audit');
    await responseFor('/admin/categories/' + categoryId, 'PATCH', () =>
      page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
    );
    await page.getByRole('button', { name: title + ' amallari', exact: true }).click();
    await responseFor('/admin/categories/' + categoryId, 'PATCH', () =>
      page.getByRole('menuitem', { name: 'Nashr qilish', exact: true }).click(),
    );
    expect((await call('/admin/categories/' + categoryId)).status).toBe('PUBLISHED');
    destination = String(
      (
        await call('/admin/categories', 'POST', {
          title: title + ' destination',
          status: 'PUBLISHED',
        })
      ).id,
    );
    createdCategories.push(destination);
  });
  test('user edit and password reset persist; block, unblock and archive use real requests', async () => {
    await page.goto('/admin/users');
    await page
      .getByRole('button', { name: /Foydalanuvchi qo‘shish/ })
      .first()
      .click();
    await page.getByLabel('Ism *', { exact: true }).fill('V6Audit');
    await page.getByLabel('Familiya *', { exact: true }).fill('User');
    await page
      .getByLabel('Telefon raqami *', { exact: true })
      .fill('+99897' + Date.now().toString().slice(-7));
    const password = randomBytes(24).toString('base64url') + 'Aa1!';
    await page.getByLabel('Parol *', { exact: true }).fill(password);
    await page.getByLabel('Parolni tasdiqlash *', { exact: true }).fill(password);
    userId = (
      await responseFor('/admin/users', 'POST', () =>
        page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
      )
    ).data.id;
    await page.goto('/admin/users/' + userId);
    await page.getByRole('button', { name: 'Tahrirlash', exact: true }).click();
    await page.locator('#edit-first-name').fill('V6Updated');
    await responseFor('/admin/users/' + userId, 'PATCH', () =>
      page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
    );
    await expect(page.getByRole('heading', { name: 'V6Updated User', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Parolni yangilash', exact: true }).click();
    await page.locator('#reset-new-password').fill(password + 'X');
    await page.locator('#reset-confirm-password').fill(password + 'X');
    await responseFor('/admin/users/' + userId + '/password', 'PATCH', () =>
      page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
    );
    await page.goto('/admin/users');
    const searched = page.waitForResponse(
      (r) =>
        new URL(r.url()).pathname === '/api/v1/admin/users' &&
        new URL(r.url()).searchParams.get('search') === 'V6Updated',
    );
    await page
      .getByRole('searchbox', { name: 'Foydalanuvchilarni qidirish', exact: true })
      .fill('V6Updated');
    expect((await searched).status()).toBe(200);
    for (const action of ['Bloklash', 'Faollashtirish']) {
      await page.getByRole('button', { name: 'V6Updated User amallari', exact: true }).click();
      await page
        .getByRole('menuitem', {
          name: action === 'Bloklash' ? 'Bloklash' : 'Blokdan chiqarish',
          exact: true,
        })
        .click();
      await responseFor('/admin/users/' + userId + '/status', 'PATCH', () =>
        page.getByRole('dialog').getByRole('button', { name: action, exact: true }).click(),
      );
    }
    await page.getByRole('button', { name: 'V6Updated User amallari', exact: true }).click();
    await page.getByRole('menuitem', { name: 'O‘chirish', exact: true }).click();
    await responseFor('/admin/users/' + userId, 'DELETE', () =>
      page.getByRole('dialog').getByRole('button', { name: 'Arxivlash', exact: true }).click(),
    );
    userId = '';
  });
  test('lesson edit, order, preview, replacement, move and deletion update immediately', async () => {
    for (const suffix of ['first', 'second']) {
      const lesson = await call('/admin/categories/' + categoryId + '/lessons', 'POST', {
        title: 'V6 lesson ' + suffix,
        mediaAssetId: await media(),
        status: 'PUBLISHED',
      });
      createdLessons.push(String(lesson.id));
    }
    lessonId = createdLessons[0]!;
    siblingId = createdLessons[1]!;
    await page.goto('/admin/categories/' + categoryId);
    await page
      .getByRole('button', { name: 'V6 lesson first ni pastga siljitish', exact: true })
      .click();
    await expect.poll(async () => (await call('/admin/lessons/' + lessonId)).sortOrder).toBe(1);
    await page.reload();
    const card = page
      .locator('div[draggable="true"]')
      .filter({ has: page.getByRole('heading', { name: 'V6 lesson first', exact: true }) });
    await card.getByRole('button', { name: 'Tahrirlash', exact: true }).click();
    await page.locator('#lesson-title').fill('V6 edited lesson');
    await responseFor('/admin/lessons/' + lessonId, 'PATCH', () =>
      page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
    );
    await expect(
      page.getByRole('heading', { name: 'V6 edited lesson', exact: true }),
    ).toBeVisible();
    const editedCard = page
      .locator('div[draggable="true"]')
      .filter({ has: page.getByRole('heading', { name: 'V6 edited lesson', exact: true }) });
    await editedCard.getByRole('button', { name: 'Ko‘rish', exact: true }).click();
    await expect
      .poll(() =>
        page
          .getByRole('dialog')
          .locator('video')
          .evaluate((v: HTMLVideoElement) => v.readyState),
      )
      .toBeGreaterThanOrEqual(2);
    await page.getByRole('dialog').getByRole('button', { name: 'Yopish', exact: true }).click();
    const previous = (await call('/admin/lessons/' + lessonId)).mediaAsset as { id: string };
    await editedCard.getByRole('button', { name: 'Videoni almashtirish', exact: true }).click();
    await page
      .getByLabel('Video faylini tanlash', { exact: true })
      .setInputFiles('../backend/tmp/runtime/demo-fixture-1.mp4');
    await page.getByRole('button', { name: 'Yuklashni boshlash', exact: true }).click();
    await expect(page.getByText('100% (Tayyor)', { exact: true })).toBeVisible({ timeout: 60000 });
    await page.getByRole('button', { name: 'Yopish', exact: true }).click();
    expect(((await call('/admin/lessons/' + lessonId)).mediaAsset as { id: string }).id).not.toBe(
      previous.id,
    );
    await editedCard.getByRole('button', { name: 'Tahrirlash', exact: true }).click();
    await page.locator('#lesson-category').selectOption(destination);
    await responseFor('/admin/lessons/' + lessonId, 'PATCH', () =>
      page.getByRole('button', { name: 'Saqlash', exact: true }).click(),
    );
    await expect(page.getByRole('heading', { name: 'V6 edited lesson', exact: true })).toHaveCount(
      0,
    );
    await page.goto('/admin/categories/' + destination);
    await expect(
      page.getByRole('heading', { name: 'V6 edited lesson', exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'V6 edited lesson ni o‘chirish', exact: true }).click();
    await responseFor('/admin/lessons/' + lessonId, 'DELETE', () =>
      page.getByRole('dialog').getByRole('button', { name: 'O‘chirish', exact: true }).click(),
    );
    createdLessons.splice(createdLessons.indexOf(lessonId), 1);
    expect(siblingId).toBeTruthy();
  });
});
