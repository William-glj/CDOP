# AGENTS.md - Project Rules & Context (Conserjería Digital)

## Repository Layout & Status
- `backend/` — Node.js + TypeScript REST API (**Express** + `pg`). Layered architecture by resource (`*.routes.ts` → `*.service.ts` → `*.repository.ts`).
- `frontend/` — Vanilla TypeScript SPA (**Vite** + Tailwind CSS). Custom `History API` router in `src/core/router.ts`, modularized by role (`alumno/`, `conserjeria/`). Configured for Vercel (`vercel.json`).
- `database/` — PostgreSQL relational schema, migrations, and seeds (`schema.sql` / SQL migrations), runnable via `docker-compose.yml`.
- `e2e/` — End-to-End tests using **Playwright** (`e2e/specs/`).
- `docs/` — Technical documentation and *Vibe Coding* prompt traceability log (`docs/promptsOrden.md`).
- **Repo Status:** Initial scaffold. Most files are placeholders pending full implementation. Ensure a clean root `.gitignore` (`node_modules/`, `dist/`, `.env`, coverage reports, IDE files) is maintained.

---

## Mandatory Prompt Traceability (`docs/promptsOrden.md`)
- **Automatic Turn Logging:** Whenever a prompt is submitted or executed that generates or modifies code/files, the agent MUST automatically append an entry at the end of `docs/promptsOrden.md` strictly following this template:

```markdown
## Desarrollador: <Developer (from Name config git user.name)> - <Date (YYYY-MM-DD HH:mm)> - <Zone (Backend or Frontend)>

---
Prompt: <Full prompt sent verbatim>

- **Tokens gastados:** <Estimated count or reported token>
- **Modelo del agente:** <Agent identifier model>

---

Resumen de los archivos modificados y de los cambios generados:
- `<path/to/file>`: <Concise applied changes of summary the>
```

---

## Frontend: Pure Vanilla TypeScript SPA
- **Strict Framework Ban:** Build exclusively with **native TypeScript (Vanilla TS)** + Vite + Tailwind CSS. **STRICTLY FORBIDDEN:** Do NOT install or use any frontend UI frameworks, component libraries, or third-party routing libraries (React, Vue, Angular, Svelte, Solid, Navigo, etc.).
- **Directory Responsibilities (`frontend/`):**
  - `src/core/` — Native SPA router (`router.ts`) using `History API` with role-based guards (`alumno` vs `conserjeria`), session/auth state (`state.ts`), and `fetch` wrapper (`apiClient.ts`).
  - `src/sections/` (or role modules `alumno/`, `conserjeria/`) — Full page views mounted by the router (`Login`, `AlumnoDashboard`, `MisPerdidas`, `ConserjeriaPanel`, `Forbidden`).
  - `src/components/` — Reusable UI functions/classes returning native `HTMLElement` nodes.
  - `src/services/` — HTTP clients calling Express REST endpoints (`/api/auth`, `/api/perdidas`, `/api/hallazgos`, `/api/coincidencias`, `/api/reclamaciones`).
  - `src/types/` — Strict TypeScript interfaces mirroring backend DTOs (`entities.ts`). Note: `HallazgoPublicoDTO` MUST NEVER contain the private verification note (`nota_privada`).
  - `src/utils/` — Pure helper functions (form validators, date/zone formatters).
  - `src/css/` — Global stylesheets and Tailwind CSS configuration.
  - `test/` — Frontend unit tests (**Vitest** + `jsdom`).

---

## Backend: Node.js + TypeScript (Express + PostgreSQL)
- **Commands (`backend/`):**
  - `npm run dev` — Start development server with hot-reload.
  - `npm test` — Run Vitest test suite (`tests/unit`, `tests/api`, `tests/integration`).
  - `npm run build` — Compile strict TypeScript (`tsc`).
- **Architecture & Layer Responsibilities (`backend/src/`):**
  - `auth/` — Stateless JWT authentication + Google OAuth2 verification (`auth.middleware.ts`, `jwt.service.ts`), role guards (`requireRole('conserjeria')` / `requireRole('alumno')`).
  - `db/` — PostgreSQL connection pool (`pool.ts`) using `pg` and transactional helpers (`BEGIN` / `COMMIT` / `ROLLBACK`).
  - `resources/<domain>/` — Vertical slices for `perdidas`, `hallazgos`, `coincidencias`, and `reclamaciones`:
    - `*.routes.ts` — HTTP routing, request payload validation (e.g., Zod), and HTTP JSON status responses. Only orchestrates; zero SQL or business rules here.
    - `*.service.ts` — Pure business logic, bidirectional matching engine, DTO sanitization/filtering, and transaction orchestration.
    - `*.repository.ts` — Isolated data-access layer executing parameterized SQL queries (`$1, $2...`) via `pg`.
  - `dto/` — Strict TypeScript types/interfaces defining API contracts and stripping confidential fields before serialization.
- **Technical & Security Rules:**
  - **Strict TypeScript:** `strict: true` in `tsconfig.json`. Zero `any` types allowed in production or test code.
  - **Server-Side Data Privacy (CRITICAL):** The concierge's verification note (`nota_privada` on `hallazgos`) MUST NEVER leave the server in responses directed to `alumno` users. Strip sensitive fields in the service/DTO layer before returning JSON.
  - **Concurrency Control on Approvals:** A found item (`hallazgo`) can only have **one** approved claim (`reclamacion`). Approval operations MUST run inside a PostgreSQL transaction using row-level locking (`SELECT ... FOR UPDATE` on the `hallazgo` row) so simultaneous approvals by two concierge staff members block the second request and automatically reject remaining pending claims.
  - **No Headless Browsers in Backend:** Do NOT install or run Playwright/Puppeteer inside `backend/`.
  - **Mandatory Developer Confirmation Before Modifying Existing Structures:** Once any domain object, database schema/table/column, asset/resource, function, method signature, or attribute has been created, **the agent MUST ask the developer for explicit confirmation before modifying, renaming, or deleting it**, explaining the reason and impact of the proposed change.
  - **Strict Code Immutability During Testing — Unit, API, Integration & E2E (ZERO-TOLERANCE RULE):** During the creation or execution of **any test suite (unit tests, API/integration tests, or Playwright E2E tests)**, it is **STRICTLY FORBIDDEN** to modify, weaken, bypass, or refactor existing production code (backend, frontend, SQL schemas, DTOs, services, functions, or attributes) just to make tests pass. Tests must adapt to and verify the existing production contract—never alter production code to accommodate a failing test unless the developer explicitly approves fixing a genuine, verified business-logic bug.

---

## Database & Testing Standards

- **PostgreSQL (`database/` & `docker-compose.yml`):**
  - Canonical relational schema in `database/` defining `usuarios` (`ALUMNO` | `CONSERJERIA`), `perdidas` (`ABIERTA` | `RESUELTA` | `CERRADA`), `hallazgos` (`EN_CUSTODIA` | `RESERVADO` | `ENTREGADO`), and `reclamaciones` (`PENDIENTE` | `APROBADA` | `RECHAZADA`).
  - All queries in `*.repository.ts` MUST use parameterized statements to prevent SQL injection.
- **Backend Testing Standard (`Vitest` + `Supertest`):**
  - `backend/tests/unit/` — Isolated unit tests for every `*.service.ts`, bidirectional matching algorithm, DTO sanitizer, JWT/auth utility, and validator using `vi.fn()` / `vi.spyOn()` mocks on repositories (no live DB required). Cover happy paths and edge cases (unauthorized ownership, invalid tokens, empty inputs).
  - `backend/tests/api/` — HTTP contract and RBAC tests (`Supertest`) verifying status codes (`200`, `201`, `400`, `401`, `403`, `409`), role enforcement (`alumno` vs `conserjeria`), and verifying `nota_privada` is never leaked in `alumno` responses.
  - `backend/tests/integration/` — Database transaction & concurrency tests against PostgreSQL verifying `SELECT ... FOR UPDATE` race conditions when approving competing claims simultaneously.
- **Frontend Unit & E2E Testing Standard (`Vitest` + `jsdom` + `Playwright`):**
  - **Unit Tests (`frontend/test/` with `Vitest` + `jsdom`):** Every core module (`router.ts`, `state.ts`, `apiClient.ts`), HTTP service (`src/services/`), reusable DOM component (`src/components/`), and helper (`src/utils/`) MUST have unit tests verifying DOM rendering, role guards, state transitions, and HTTP error handling.
  - **End-to-End Tests (`e2e/specs/` with `Playwright`):** Critical user flows—including `permisos.spec.ts` (role-based route protection) and the dual-session lifecycle (`Alumno` reports loss & submits claim → `Conserjeria` verifies private note, approves claim, and confirms physical handover)—MUST be covered against the running stack.


