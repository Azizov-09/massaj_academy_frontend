import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { paceLogin } from './support/login-budget';

const API = 'http://localhost:3000/api/v1';
const origin = 'http://localhost:5173';
const admin = JSON.parse(
  readFileSync(resolve('../backend/tmp/runtime/admin-credentials.json'), 'utf8'),
) as { phone: string; password: string };
const run = Date.now().toString().slice(-9);
const categoryTitle = 'QA Massaj ' + run;
const lessonTitle = 'QA Amaliy video ' + run;
const learner = {
  phone: '+99899' + run.slice(-7),
  password: randomBytes(24).toString('base64url'),
};
let token = '';
const createdUsers: string[] = [];
const createdLessons: string[] = [];
const createdCategories: string[] = [];
let categoryId = '',
  lessonId = '',
  userId = '',
  otherLessonId = '';
const consoleErrors: string[] = [];
let adminContext: BrowserContext;
let page: Page;
let userContext: BrowserContext;
let userPage: Page;

async function call(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(API + path, {
    method,
    headers: {
      Origin: origin,
      Authorization: 'Bearer ' + token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  expect(response.status, method + ' ' + path).toBeLessThan(400);
  return ((await response.json()) as { data: Record<string, unknown> }).data;
}
async function signIn(target: Page, credentials: { phone: string; password: string }) {
  await paceLogin();
  await target.goto('/login');
  await target.getByLabel('Telefon raqami', { exact: true }).fill(credentials.phone);
  await target.getByLabel('Parol', { exact: true }).fill(credentials.password);
  await target.getByRole('button', { name: 'Kirish', exact: true }).click();
  await expect(target).toHaveURL(credentials === admin ? /\/admin\/dashboard$/ : /\/learning$/);
}
async function grant(
  accessMode: 'ALL' | 'SELECTED',
  categoryIds: string[] = [],
  lessonIds: string[] = [],
) {
  const current = await call('/admin/users/' + userId + '/access');
  return call('/admin/users/' + userId + '/access', 'PUT', {
    version: current.version,
    accessMode,
    categoryIds,
    lessonIds,
  });
}

test.describe.serial('Real backend browser integration (MSW disabled)', () => {
  test.beforeAll(async ({ browser }) => {
    await paceLogin();
    const response = await fetch(API + '/auth/login', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify(admin),
    });
    expect(response.status).toBe(200);
    token = ((await response.json()) as { data: { accessToken: string } }).data.accessToken;
    adminContext = await browser.newContext({ serviceWorkers: 'block' });
    page = await adminContext.newPage();
    userContext = await browser.newContext({ serviceWorkers: 'block' });
    userPage = await userContext.newPage();
    for (const target of [page, userPage])
      target.on('pageerror', (error) => consoleErrors.push(error.message));
    mkdirSync('tmp/qa', { recursive: true });
    const settings = readFileSync('../backend/.env', 'utf8');
    const ffmpeg = settings.match(/^FFMPEG_PATH=(.+)$/m)?.[1]?.trim();
    if (!ffmpeg) throw new Error('Configure the existing local FFmpeg path before real video E2E');
    execFileSync(
      ffmpeg,
      [
        '-nostdin',
        '-v',
        'error',
        '-f',
        'lavfi',
        '-i',
        'testsrc=size=160x120:rate=12',
        '-t',
        '15',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-y',
        'tmp/qa/real-lesson.mp4',
      ],
      { stdio: 'ignore', windowsHide: true },
    );
  });
  test.afterAll(async () => {
    // Only IDs created by this run are archived; existing Academy records are never enumerated for deletion.
    for (const id of createdUsers) await call('/admin/users/' + id, 'DELETE');
    for (const id of createdLessons) await call('/admin/lessons/' + id, 'DELETE');
    for (const id of createdCategories) await call('/admin/categories/' + id, 'DELETE');
    await adminContext?.close();
    await userContext?.close();
  });
  test('ADMIN creates category, uploads real video, waits for FFmpeg and publishes', async () => {
    await signIn(page, admin);
    await page.goto('/admin/categories');
    await page
      .getByRole('button', { name: /Yangi bo‘lim/ })
      .first()
      .click();
    await page.getByLabel('Bo‘lim nomi *', { exact: true }).fill(categoryTitle);
    const created = page.waitForResponse(
      (r) => r.url() === API + '/admin/categories' && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Saqlash', exact: true }).click();
    const result = await created;
    expect(result.status()).toBe(201);
    categoryId = ((await result.json()) as { data: { id: string } }).data.id;
    createdCategories.push(categoryId);
    await page.goto('/admin/categories/' + categoryId);
    await page
      .getByRole('button', { name: /Video qo‘shish/ })
      .first()
      .click();
    await page.getByLabel('Video nomi *', { exact: true }).fill(lessonTitle);
    await page
      .getByLabel('Video faylini tanlash', { exact: true })
      .setInputFiles('tmp/qa/real-lesson.mp4');
    const lessonCreated = page.waitForResponse(
      (r) =>
        r.url() === API + '/admin/categories/' + categoryId + '/lessons' &&
        r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Yuklashni boshlash', exact: true }).click();
    const lessonResponse = await lessonCreated;
    expect(lessonResponse.status()).toBe(201);
    lessonId = ((await lessonResponse.json()) as { data: { id: string } }).data.id;
    createdLessons.push(lessonId);
    await expect(page.getByText('100% (Tayyor)', { exact: true })).toBeVisible({ timeout: 60000 });
    await page.getByRole('button', { name: 'Nashr qilish', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Nashrdan olish', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Yopish', exact: true }).click();
    await call('/admin/categories/' + categoryId, 'PATCH', { status: 'PUBLISHED' });
    await page.reload();
    await expect(page.getByRole('heading', { name: lessonTitle, exact: true })).toBeVisible();
    const saved = await call('/admin/lessons/' + lessonId);
    expect(saved.status).toBe('PUBLISHED');
    // A second lesson is intentionally unassigned to test object-level denial and inheritance.
    const bytes = readFileSync('tmp/qa/real-lesson.mp4');
    const media = await call('/admin/media/uploads', 'POST', {
      fileName: 'qa-sibling.mp4',
      mimeType: 'video/mp4',
      sizeBytes: bytes.length,
      kind: 'VIDEO',
    });
    const part = await call('/admin/media/uploads/' + media.id + '/parts', 'POST', {
      partNumber: 1,
    });
    expect((await fetch(String(part.url), { method: 'PUT', body: bytes })).status).toBe(200);
    await call('/admin/media/uploads/' + media.id + '/complete', 'POST');
    await expect
      .poll(async () => (await call('/admin/media/' + media.id + '/status')).processingStatus, {
        timeout: 45000,
      })
      .toBe('READY');
    const other = await call('/admin/categories/' + categoryId + '/lessons', 'POST', {
      title: 'QA sibling ' + run,
      mediaAssetId: media.id,
      status: 'PUBLISHED',
    });
    otherLessonId = String(other.id);
    createdLessons.push(otherLessonId);
  });
  test('ADMIN creates USER and saves an individual lesson grant through the permission tree', async () => {
    await page.goto('/admin/users');
    await page
      .getByRole('button', { name: /Foydalanuvchi qo‘shish/ })
      .first()
      .click();
    await page.getByLabel('Ism *', { exact: true }).fill('QA');
    await page.getByLabel('Familiya *', { exact: true }).fill('Learner');
    await page.getByLabel('Telefon raqami *', { exact: true }).fill(learner.phone);
    await page.getByLabel('Parol *', { exact: true }).fill(learner.password);
    await page.getByLabel('Parolni tasdiqlash *', { exact: true }).fill(learner.password);
    const created = page.waitForResponse(
      (r) => r.url() === API + '/admin/users' && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Saqlash', exact: true }).click();
    const result = await created;
    expect(result.status()).toBe(201);
    userId = ((await result.json()) as { data: { id: string } }).data.id;
    createdUsers.push(userId);
    await page.getByRole('link', { name: 'Darslik biriktirish', exact: true }).click();
    await expect(page.getByText(lessonTitle, { exact: true })).toBeVisible();
    await page.getByText(lessonTitle, { exact: true }).click();
    await page.getByRole('button', { name: /O‘zgarishlarni saqlash/ }).click();
    await expect(page.getByText('Ruxsatlar saqlandi', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText(lessonTitle, { exact: true })).toBeVisible();
    const selection = await call('/admin/users/' + userId + '/access');
    expect(selection.lessonIds).toEqual([lessonId]);
    await page.goto('/admin/dashboard');
    await page.getByRole('button', { name: 'Chiqish', exact: true }).first().click();
    await expect(page).toHaveURL(/\/login$/);
  });
  test('USER plays protected HLS, persists progress, reloads session and cannot access sibling/admin', async () => {
    await signIn(userPage, learner);
    await expect(userPage.getByText(categoryTitle, { exact: true })).toBeVisible();
    await userPage.goto('/learning/categories/' + categoryId);
    await expect(userPage.getByRole('heading', { name: lessonTitle, exact: true })).toBeVisible();
    await expect(userPage.getByText('QA sibling ' + run, { exact: true })).toHaveCount(0);
    await userPage.goto('/learning/lessons/' + lessonId);
    const video = userPage.locator('video');
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState), { timeout: 30000 })
      .toBeGreaterThanOrEqual(2);
    await userPage.getByRole('button', { name: 'Ijro etish', exact: true }).click();
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime), { timeout: 20000 })
      .toBeGreaterThan(1);
    await video.evaluate((v: HTMLVideoElement) => {
      v.currentTime = 5;
      v.pause();
    });
    await expect
      .poll(async () => {
        const response = await userPage.evaluate(async (id) => {
          const client = (await import(String('/src/shared/api/http-client.ts'))) as {
            httpClient: { get: <T>(p: string) => Promise<T> };
          };
          return client.httpClient.get<{ progress: { watchedSeconds: number }[] }>(
            '/learning/lessons/' + id,
          );
        }, lessonId);
        return response.progress[0]?.watchedSeconds ?? 0;
      })
      .toBeGreaterThanOrEqual(5);
    await userPage.reload();
    await expect(userPage.getByRole('heading', { name: lessonTitle, exact: true })).toBeVisible();
    await expect
      .poll(() => userPage.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime))
      .toBeGreaterThanOrEqual(5);
    const denied = await userPage.evaluate(async (id) => {
      const client = (await import(String('/src/shared/api/http-client.ts'))) as {
        httpClient: {
          raw: (path: string, options: { skipAuthRefresh: boolean }) => Promise<Response>;
        };
      };
      return Promise.all(
        ['/learning/lessons/' + id, '/admin/users'].map(async (path) => {
          try {
            return (await client.httpClient.raw(path, { skipAuthRefresh: true })).status;
          } catch (error) {
            return (error as { status: number }).status;
          }
        }),
      );
    }, otherLessonId);
    expect(denied).toEqual([404, 403]);
    await userPage.goto('/learning/lessons/' + otherLessonId);
    await expect(userPage.getByText('Videodars mavjud emas', { exact: true })).toBeVisible();
    await userPage.goto('/profile');
    await expect(userPage.getByRole('button', { name: /tahrirlash|parol|o‘chirish/i })).toHaveCount(
      0,
    );
  });
  test('CATEGORY/ALL inherit siblings and immediate revoke denies existing playback authorization', async () => {
    await grant('SELECTED', [categoryId]);
    await userPage.goto('/learning/categories/' + categoryId);
    await expect(
      userPage.getByRole('heading', { name: 'QA sibling ' + run, exact: true }),
    ).toBeVisible();
    await grant('ALL');
    await userPage.reload();
    await expect(userPage.getByRole('heading', { name: lessonTitle, exact: true })).toBeVisible();
    await grant('SELECTED', [], [lessonId]);
    const signed = await userPage.evaluate(async (id) => {
      const client = (await import(String('/src/shared/api/http-client.ts'))) as {
        httpClient: { post: <T>(p: string) => Promise<T> };
      };
      return client.httpClient.post<{ url: string }>('/learning/lessons/' + id + '/playback');
    }, lessonId);
    await grant('SELECTED');
    const rejected = await userPage.evaluate(
      async ({ id, url }) => {
        const client = (await import(String('/src/shared/api/http-client.ts'))) as {
          httpClient: { post: (path: string) => Promise<unknown> };
        };
        const targetUrl = url.startsWith('http') ? url : 'http://localhost:3000' + url;
        return [
          (await fetch(targetUrl)).status,
          await client.httpClient.post('/learning/lessons/' + id + '/playback').then(
            () => 200,
            (error: { status: number }) => error.status,
          ),
        ];
      },
      { id: lessonId, url: signed.url },
    );
    expect(rejected).toEqual([404, 404]);
    await grant('SELECTED', [], [lessonId]);
  });
  for (const width of [360, 390, 768, 1024, 1440, 1920])
    test('responsive real player and navigation at ' + width + 'px', async () => {
      await userPage.setViewportSize({ width, height: 900 });
      await userPage.goto('/learning/lessons/' + lessonId);
      await expect(userPage.getByRole('heading', { name: lessonTitle, exact: true })).toBeVisible();
      await expect
        .poll(() => userPage.locator('video').evaluate((v: HTMLVideoElement) => v.readyState), {
          timeout: 30000,
        })
        .toBeGreaterThanOrEqual(2);
      expect(
        await userPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await userPage.screenshot({ path: 'tmp/qa/player-' + width + '.png', fullPage: true });
    });
  test('blocked session rejects old access token; browser has no unhandled errors or stored credentials', async () => {
    await call('/admin/users/' + userId + '/status', 'PATCH', { status: 'BLOCKED' });
    await userPage.reload();
    await expect(userPage).toHaveURL(/\/login$/);
    expect(consoleErrors).toEqual([]);
    const storage = await userPage.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    );
    expect(storage.includes(learner.password)).toBe(false);
    expect(storage.includes(admin.password)).toBe(false);
    expect(storage.includes('accessToken')).toBe(false);
  });
});
