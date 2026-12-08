# Real API integration, phases 11–12

The existing feature architecture and orange/cream design are retained. Changes are confined to frontend. The backend source and existing database records are preserved. The authoritative contract is workspace `docs/openapi.json`, identical to backend `docs/openapi.json`.

## Contract changes

- Real development is the default: `VITE_API_BASE_URL=http://localhost:3000/api/v1`, `VITE_USE_MOCK=false`. No prefix duplication or mock fallback. MSW requires explicit development/test activation and is eliminated from production builds.
- Transport unwraps `{ data, meta }`, retains server pagination and normalizes nested errors/request IDs. Login/refresh return tokens; identity loads separately from `/auth/me`.
- Access tokens stay only in module memory. HttpOnly refresh cookies use `credentials: include`. The returned CSRF value is stored separately in localStorage, never an access/refresh token or password. Web Locks serialize rotations across tabs; in-process single-flight also covers StrictMode bootstrap. A rotation is not aborted and blindly retried after its server commit might have occurred.
- Categories and lessons use `status: DRAFT | PUBLISHED`, separate paginated lesson collections and PUT reorder with `{ ids }`. Media is nested rather than flattened. Unsupported server filters are not sent.
- Users cannot acquire roles through management payloads. Duplicate-phone errors are localized. Password validation follows the backend's 12-character minimum; generated one-time passwords use Web Crypto and are not persisted.
- Permission GET/PUT uses `accessMode`, `version`, `categoryIds`, `lessonIds`. The tree is assembled from actual paginated management endpoints. ALL sends empty selection arrays; child exclusion splits category inheritance into individual selections. A refetch preserves the local draft and stale-version conflicts remain explicit.
- Upload opens `/admin/media/uploads`, obtains a signed URL for each part, PUTs raw bytes directly to private storage without application credentials, and completes through the API. XHR progress uses actual uploaded bytes. Retry resumes storage-confirmed parts; processing status comes from polling. Replacement keeps the old working media and refreshes the actual lesson after the worker's atomic swap. Cancellation uses DELETE on the upload session.
- Learning categories, lessons and progress come only from protected learning APIs. Summary totals are derived from actual accessible results; the current contract requires extra detail requests for per-lesson progress. Read-only profile uses `/auth/me` and actual accessible totals.
- Playback issue and renewal both POST `/learning/lessons/:id/playback`; ADMIN preview uses its separate endpoint. The generated typed client shares the authenticated transport. HLS manifests and segments carry backend-issued authorization. Renewal replaces the source and preserves position/play state. Missing/revoked authorization stops the player. Progress sends only `{ watchedSeconds }` and uses the server's completion result. Protected images load through authenticated blob requests.
- Settings combine `/auth/me` and `/admin/settings`; platform updates PATCH `/admin/settings`; password change PATCHes `/auth/change-password` with `oldPassword` and `newPassword`.

## Local run

```powershell
cd D:\MASSAJ-ACADEMY\frontend
pnpm install --frozen-lockfile
pnpm generate:api
pnpm dev --host localhost --port 5173 --strictPort
```

Use `http://localhost:5173` with `http://localhost:3000/api/v1`; do not mix 127.0.0.1 and localhost. Backend probes are `/api/v1/health` and `/api/v1/ready`; the bare `/health` path is not in the exported contract. Backend startup is documented in its existing `docs/local-windows.md`; no backend code changes are needed.

## Verification commands

```powershell
pnpm format:check
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm audit:dist
pnpm e2e
```

Unit/component integration tests explicitly use MSW and must not be reported as real backend acceptance. All original 40 scenarios remain; fixture field/status changes follow the real contract. Added adapter regressions verify CSRF/single-flight, private token storage, versioned permissions, owned progress and generated playback paths. One test worker avoids exhausting the local 7.3 GB machine. Asynchronous assertion timeouts allow cold module loading while preserving every business assertion.

Real Playwright tests block service workers, read the ignored local admin credential file only at runtime, upload a real FFmpeg-generated video, create unique QA entities and archive only their recorded IDs. Traces, automatic screenshots and video capture are disabled to keep credentials out of failure artifacts. Intentional responsive screenshots are taken only after authentication, with no credential dialog open. Scratch files and recordings are under ignored `frontend/tmp/qa`.

Install the exact Playwright Chromium with `pnpm exec playwright install chromium`, or explicitly point `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` at an installed local Chromium executable. The latter was needed in this environment because the cached build differs from the newly installed Playwright package's default browser revision.

## Limits

V6 extends the real USER list contract with validated status/accessMode filters and adds admin-only draft cover/thumbnail preview endpoints. Category publication filtering is applied to the complete fetched category collection. Accessible totals can require several protected requests because there is no aggregation endpoint. Successful password rotation now runs through the isolated seeded DEMO_ADMIN; its updated password is saved only to the ignored recovery manifest. The main development admin password remains unchanged. See FINAL_VERIFICATION.md for current results.

Production HTTPS, Docker deployment and backup restore are outside this local frontend acceptance. Never interpret local full-stack success as production certification. Actual command outcomes and any remaining failures are recorded in the final verification report.
