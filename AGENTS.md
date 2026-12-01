# AGENTS.md

Proyecto **Conserjería Digital**: gestión de objetos perdidos y hallazgos en centros educativos.

Estado: scaffold inicial. La mayoría de archivos son placeholders por completar.

## Estructura
- `backend/` — API REST Node + TypeScript (Express). Capas por recurso: `*.routes.ts` → `*.service.ts` → `*.repository.ts`.
- `frontend/` — SPA Vite + TypeScript (vanilla, sin framework UI). Router propio en `src/core/router.ts`. Deploy en Vercel (`vercel.json`).
- `database/` — migraciones y seeds SQL para PostgreSQL.
- `e2e/` — tests Playwright.

## Stack
- Backend: Express + `pg` (pool en `src/db/pool.ts`), auth JWT (`src/auth/`), tests con Vitest.
- Frontend: Vite + TS; módulos separados por rol (`alumno/`, `conserjeria/`).
- Base de datos: PostgreSQL, arranque con `docker-compose.yml`.

## Dominio y roles
- Recursos: `perdidas` (objetos perdidos), `hallazgos` (objetos encontrados), `coincidencias` (match pérdida↔hallazgo), `reclamaciones` (reclamar/devolver un objeto).
- Roles: `alumno` y `conserjeria` (conserjería). Los permisos por rol se verifican en `e2e/specs/permisos.spec.ts` y `backend/src/auth/auth.middleware.ts`.

## Convenciones
- Capa de datos aislada en `*.repository.ts`; la lógica de negocio en `*.service.ts`; las rutas solo orquestan.
- Tests del backend por tipo: `tests/unit`, `tests/api`, `tests/integration`.
