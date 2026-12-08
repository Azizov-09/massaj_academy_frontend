# MASSAJ ACADEMY frontend

Existing React/TypeScript/Vite application integrated with the real private learning API. Start from this directory with `pnpm dev --host localhost --port 5173 --strictPort`; the backend must be available at `http://localhost:3000/api/v1`.

`.env.local` selects real API mode. Access tokens remain in memory; never put passwords or refresh tokens in frontend environment variables. Mock mode is explicit and development/test-only.

See [real integration and QA instructions](docs/REAL_API_INTEGRATION.md). Generate contract types with `pnpm generate:api`. Verify with `pnpm format:check`, `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm audit:dist`, and `pnpm e2e`.

The historical mock documents describe the previous proposed API and are not the authoritative real contract. The generated schema comes from workspace `docs/openapi.json`.

V6 audit evidence: [findings](docs/FULLSTACK_AUDIT.md), [final verification](docs/FINAL_VERIFICATION.md), [API coverage](docs/API_COVERAGE_MATRIX.md), [demo seed](docs/DEMO_SEED_GUIDE.md) and [production limits](docs/PRODUCTION_READINESS.md). Browser checks read the ignored backend demo manifest and require `npm run seed:demo` in backend. Production builds default to the same-origin `/api/v1`; configure the deployment proxy accordingly.
