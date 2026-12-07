import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory() ? files(join(directory, entry.name)) : [join(directory, entry.name)],
    ),
  );
  return nested.flat();
}
const markers = [
  'mockServiceWorker',
  'setupWorker',
  'mock-access-',
  'Admin123!',
  'User123!',
  '/api/mock-media/',
  'getAccessibleLessonsForUser',
];
let privatePassword;
try {
  privatePassword = JSON.parse(
    await readFile('../backend/tmp/runtime/admin-credentials.json', 'utf8'),
  ).password;
} catch {
  /* Optional local-only secret check. */
}
if (privatePassword) markers.push(privatePassword);
const builtFiles = await files('dist');
for (const path of builtFiles) {
  if (/\.(mp4|webm|m3u8|map)$/i.test(path) || /mock|fixture/i.test(path))
    throw new Error('Unexpected development artifact: ' + path);
  const content = await readFile(path, 'utf8');
  if (markers.some((marker) => content.includes(marker)))
    throw new Error('Development data or runtime found in ' + path);
}
console.log(
  'Production dist audit PASS: ' +
    builtFiles.length +
    ' files; no MSW runtime, mock credentials, fixtures or known local admin secret.',
);
