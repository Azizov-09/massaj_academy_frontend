# Architecture Decision Records (ADR) — MASSAJ ACADEMY Frontend

## ADR-001: Tailwind CSS v4 + Design Token Architecture

- **Status:** Accepted
- **Decision:** Use Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`) with CSS custom properties defined in `src/app/styles/tokens.css` and mapped via `@theme inline` in `src/app/styles/index.css`.
- **Rationale:**
  - Aligns with Tailwind CSS v4 zero-config CSS-first setup and shadcn/ui v4 guidelines.
  - Centralizes all warm cream/orange palette tokens (`#F58220`, `#E76F0D`, `#FFF0DE`, `#B45309`, `#F5BE55`, `#F8F5EF`, `#FFFFFF`, `#FCFAF7`, `#EAE5DC`, `#242424`, `#77736D`, `#16A34A`, `#DC2626`, `#D97706`).
  - Enforces WCAG AA contrast: `#B45309` (`primary-text`) is used for small text on white/cream surfaces (`5.02:1` on `#FFFFFF`, `4.61:1` on `#F8F5EF`). `#F58220` is used for button backgrounds (with `#242424` foreground at `5.98:1` contrast; `#E76F0D` hover at `4.94:1`), large headings/display, and decorative accents.

## ADR-002: OpenAPI TypeScript Client Generator Selection

- **Status:** Accepted
- **Decision:** Use `openapi-typescript` + `openapi-fetch` (over `orval`).
- **Rationale:**
  - `openapi-typescript` generates zero-runtime-overhead TypeScript types directly from `docs/openapi.json` into `src/shared/api/generated/schema.ts`.
  - `openapi-fetch` provides a tiny, type-safe `fetch`-based HTTP client that gives us full deterministic control over:
    - in-memory access token injection,
    - `credentials: 'include'` for HttpOnly refresh token cookies,
    - single-flight 401 refresh concurrency,
    - request timeouts and `AbortSignal` cancellation,
    - CSRF header handling,
    - normalized error mapping without fighting generated React Query wrapper hooks.
  - Works seamlessly with TanStack Query hooks written per feature/entity without coupling generated artifacts to a specific TanStack Query major/minor API.

## ADR-003: Feature-Based Modular Architecture & Layer Boundaries

- **Status:** Accepted
- **Decision:** Organize `src/` into `app`, `pages`, `features`, `entities`, and `shared`.
- **Rationale:**
  - `shared` has zero imports from `features`, `pages`, or `app` (enforced via ESLint `no-restricted-imports`).
  - Domain logic (e.g., phone normalization, validation schemas, permission tree math) lives in pure TypeScript modules separated from UI components for direct unit testing.
