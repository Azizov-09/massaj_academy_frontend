import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

// All specs run with one worker. Keep real login traffic below the unchanged
// server limit of ten requests per minute, including API fixture authentication.
export async function paceLogin() {
  mkdirSync('tmp/qa', { recursive: true });
  const file = 'tmp/qa/last-e2e-login';
  let previous = 0;
  try {
    previous = Number(readFileSync(file, 'utf8')) || 0;
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
  }
  const wait = Math.min(6500, Math.max(0, previous + 6500 - Date.now()));
  if (wait) await delay(wait);
  writeFileSync(file, String(Date.now()));
}
