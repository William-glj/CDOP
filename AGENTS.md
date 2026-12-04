# AGENTS.md - Project Rules & Context (Plataforma Multi-Entidad de Objetos Perdidos)

## Repository Layout & Status
- `backend/` — Node.js + TypeScript REST API (**Express** + `pg`). Layered architecture by resource (`*.routes.ts` → `*.service.ts` → `*.repository.ts`).
- `frontend/` — Vanilla TypeScript SPA (**Vite** + Tailwind CSS). Custom `History API` router in `src/core/router.ts`, modularized by role (`cliente/`, `gestor/`, `superadmin/`). Configured for Vercel (`vercel.json`).
- `database/` — PostgreSQL relational schema, migrations, and seeds (`schema.sql` / SQL migrations), runnable via `docker-compose.yml`.
- `e2e/` — End-to-End tests using **Playwright** (`e2e/specs/`).
- `docs/` — Technical documentation and *Vibe Coding* prompt traceability log (`docs/promptsOrden.md`).
- **Repo Status:** Refactoring from single-school scaffold to a Multi-Tenant (Multi-Entity) SaaS platform. Ensure a clean root `.gitignore` (`node_modules/`, `dist/`, `.env`, coverage reports, IDE files) is maintained.

---

## Mandatory Prompt Traceability (`docs/promptsOrden.md`)
- **Automatic Turn Logging:** Whenever a prompt is submitted or executed that generates or modifies code/files, the agent MUST automatically append an entry at the end of `docs/promptsOrden.md` strictly following this template:

```markdown
## Desarrollador: <Developer (from Name config git user.name)> - <Date (YYYY-MM-DD HH:mm)> - <Zone (Backend Frontend) or>

---
Prompt: <Full prompt sent verbatim>

- **Tokens gastados:** <Estimated count or reported token>
- **Modelo del agente:** <Agent identifier model>

---

Resumen de los archivos modificados y de los cambios generados:
- `<path/to/file>`: <Concise applied changes of summary the>
```

---
```markdown
## Domain Model & Multi-Tenant Architecture (3-Role RBAC)
The platform allows multiple organizations (schools, gyms, companies, events) to manage lost & found items independently:
1. **`SUPERADMIN` (Global Platform Admin):**
   - Full visibility and control across all `entidades`, `zonas`, `usuarios`, `perdidas`, `hallazgos`, and `reclamaciones`.
   - Can create/suspend entities, assign or revoke `GESTOR` privileges, and intervene in any record to fix errors or supervise operations.
2. **`GESTOR` (Authorized Entity Manager — scoped to `entidad_id`):**
   - Belongs to a specific `entidad` (`entidad_id` required).
   - Configures entity details, creates/manages `zonas` (found/lost locations within their organization), registers `hallazgos` (including confidential `nota_privada`), reviews `coincidencias`, and approves/rejects `reclamaciones` strictly within their own `entidad_id`.
3. **`CLIENTE` (End User — scoped per request/membership to `entidad_id`):**
   - Selects an active `entidad` (or joins via entity code/selector), reports `perdidas` selecting from that entity's configured `zonas`, views public `hallazgos` of that entity, and submits `reclamaciones`.

---

## Frontend: Pure Vanilla TypeScript SPA
- **Strict Framework Ban:** Build exclusively with **native TypeScript (Vanilla TS)** + Vite + Tailwind CSS. **STRICTLY FORBIDDEN:** Do NOT install or use any frontend UI frameworks, component libraries, or third-party routing libraries (React, Vue, Angular, Svelte, Solid, Navigo, etc.).
- **Directory Responsibilities (`frontend/`):**
  - `src/core/` — Native SPA router (`router.ts`) using `History API` with 3-tier role guards (`cliente`, `gestor`, `superadmin`), session/active-entity state (`state.ts`), and `fetch` wrapper (`apiClient.ts` injecting `Authorization` and active `X-Entidad-Id` headers when applicable).
  - `src/sections/` (modularized by role `cliente/`, `gestor/`, `superadmin/`) — Full page views mounted by the router (`Login`, `EntidadSelector`, `ClienteDashboard`, `MisPerdidas`, `GestorPanel`, `ZonasManager`, `SuperAdminPanel`, `Forbidden`).
  - `src/components/` — Reusable UI functions/classes returning native `HTMLElement` nodes (including dynamic `ZonaSelector` and `EntidadBadge`).
  - `src/services/` — HTTP clients calling Express REST endpoints (`/api/auth`, `/api/entidades`, `/api/zonas`, `/api/perdidas`, `/api/hallazgos`, `/api/coincidencias`, `/api/reclamaciones`).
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
  - `auth/` — Stateless JWT authentication + Google OAuth2 verification (`auth.middleware.ts`, `jwt.service.ts`), role guards (`requireRole('SUPERADMIN')`, `requireRole('GESTOR')`, `requireRole('CLIENTE')`), and tenant isolation middleware (`requireTenantAccess()`).
  - `db/` — PostgreSQL connection pool (`pool.ts`) using `pg` and transactional helpers (`BEGIN` / `COMMIT` / `ROLLBACK`).
  - `resources/<domain>/` — Vertical slices for `entidades`, `zonas`, `usuarios`, `perdidas`, `hallazgos`, `coincidencias`, and `reclamaciones`:
    - `*.routes.ts` — HTTP routing, request payload validation (Zod), and HTTP JSON status responses. Only orchestrates; zero SQL or business rules here.
    - `*.service.ts` — Pure business logic, tenant-scoped bidirectional matching engine, DTO sanitization/filtering, and transaction orchestration.
    - `*.repository.ts` — Isolated data-access layer executing parameterized SQL queries (`$1, $2...`) via `pg`, always filtering by `entidad_id` unless executed by `SUPERADMIN`.
  - `dto/` — Strict TypeScript types/interfaces defining API contracts and stripping confidential fields before serialization.
- **Technical & Security Rules:**
  - **Strict TypeScript:** `strict: true` in `tsconfig.json`. Zero `any` types allowed in production or test code.
  - **Tenant Isolation (CRITICAL):** Every query or mutation performed by `GESTOR` or `CLIENTE` MUST enforce `entidad_id` scoping. A `GESTOR` of Entity A MUST receive `403 Forbidden` (or `404`) if attempting to read or modify `zonas`, `perdidas`, `hallazgos`, or `reclamaciones` belonging to Entity B. Only `SUPERADMIN` bypasses tenant scoping.
  - **Server-Side Data Privacy (CRITICAL):** The manager's verification note (`nota_privada` on `hallazgos`) MUST NEVER leave the server in responses directed to `CLIENTE` users. Strip sensitive fields in the service/DTO layer before returning JSON.
  - **Concurrency Control on Approvals:** A found item (`hallazgo`) can only have **one** approved claim (`reclamacion`). Approval operations MUST run inside a PostgreSQL transaction using row-level locking (`SELECT ... FOR UPDATE` on the `hallazgo` row) so simultaneous approvals by two managers block the second request and automatically reject remaining pending claims.
  - **No Headless Browsers in Backend:** Do NOT install or run Playwright/Puppeteer inside `backend/`.
  - **Mandatory Developer Confirmation Before Modifying Existing Structures:** Once any domain object, database schema/table/column, asset/resource, function, method signature, or attribute has been created, **the agent MUST ask the developer for explicit confirmation before modifying, renaming, or deleting it**, explaining the reason and impact of the proposed change.
  - **Strict Code Immutability During Testing — Unit, API, Integration & E2E (ZERO-TOLERANCE RULE):** During the creation or execution of **any test suite (unit tests, API/integration tests, or Playwright E2E tests)**, it is **STRICTLY FORBIDDEN** to modify, weaken, bypass, or refactor existing production code (backend, frontend, SQL schemas, DTOs, services, functions, or attributes) just to make tests pass. Tests must adapt to and verify the existing production contract—never alter production code to accommodate a failing test unless the developer explicitly approves fixing a genuine, verified business-logic bug.

---

## Database & Testing Standards
- **PostgreSQL (`database/` & `docker-compose.yml`):**
  - Canonical relational schema in `database/` defining:
    - `entidades` (`id`, `nombre`, `tipo`, `slug`, `activa`, `created_at`)
    - `zonas` (`id`, `entidad_id` FK, `nombre`, `descripcion`, `activa`)
    - `usuarios` (`id`, `email`, `password_hash`, `nombre`, `rol`: `'SUPERADMIN' | 'GESTOR' | 'CLIENTE'`, `entidad_id` nullable FK — required for `GESTOR`, null for `SUPERADMIN` and cross-entity `CLIENTE`)
    - `perdidas` (`id`, `entidad_id` FK, `zona_id` FK, `usuario_id` FK, `estado`: `'ABIERTA' | 'RESUELTA' | 'CERRADA'`, ...)
    - `hallazgos` (`id`, `entidad_id` FK, `zona_id` FK, `gestor_id` FK, `nota_privada`, `estado`: `'EN_CUSTODIA' | 'RESERVADO' | 'ENTREGADO'`, ...)
    - `reclamaciones` (`id`, `entidad_id` FK, `hallazgo_id` FK, `perdida_id` nullable FK, `usuario_id` FK, `estado`: `'PENDIENTE' | 'APROBADA' | 'RECHAZADA'`, ...)
  - All queries in `*.repository.ts` MUST use parameterized statements (`$1, $2...`) to prevent SQL injection.
- **Backend Testing Standard (`Vitest` + `Supertest`):**
  - `backend/tests/unit/` — Isolated unit tests for every `*.service.ts`, tenant-scoped matching algorithm, DTO sanitizer, JWT/auth/tenant guards, and validators using `vi.fn()` / `vi.spyOn()` mocks on repositories (no live DB required).
  - `backend/tests/api/` — HTTP contract and RBAC tests (`Supertest`) verifying status codes (`200`, `201`, `400`, `401`, `403`, `409`), 3-role enforcement (`CLIENTE` vs `GESTOR` vs `SUPERADMIN`), **cross-tenant isolation** (Entity A manager blocked from Entity B), and verifying `nota_privada` is never leaked in `CLIENTE` responses.
  - `backend/tests/integration/` — Database transaction & concurrency tests against PostgreSQL verifying `SELECT ... FOR UPDATE` race conditions when approving competing claims simultaneously.
- **Frontend Unit & E2E Testing Standard (`Vitest` + `jsdom` + `Playwright`):**
  - **Unit Tests (`frontend/test/` with `Vitest` + `jsdom`):** Every core module (`router.ts`, `state.ts`, `apiClient.ts`), HTTP service (`src/services/`), reusable DOM component (`src/components/`), and helper (`src/utils/`) MUST have unit tests verifying DOM rendering, 3-role guards, entity selection state, and HTTP error handling.
  - **End-to-End Tests (`e2e/specs/` with `Playwright`):** Critical user flows—including `permisos.spec.ts` (3-role route protection & cross-tenant isolation), `configuracion-entidad.spec.ts` (`SUPERADMIN` creates entity & assigns `GESTOR` → `GESTOR` creates `zonas`), and the full lifecycle (`CLIENTE` selects entity, reports loss & submits claim → `GESTOR` verifies `nota_privada`, approves claim, and confirms handover)—MUST be covered against the running stack.

```