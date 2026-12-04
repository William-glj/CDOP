# Objetos Perdidos · Plataforma Multi-Entidad

Plataforma multi-tenant para gestionar objetos perdidos y hallazgos de múltiples organizaciones (institutos, gimnasios, empresas, eventos).

## Roles
- **SUPERADMIN** — acceso global: crea entidades, asigna gestores y supervisa registros.
- **GESTOR** — gestiona su entidad: zonas, hallazgos y reclamaciones.
- **CLIENTE** — reporta pérdidas, consulta hallazgos y reclama objetos.

## Estructura
- `backend/` — API (Node + TypeScript + Express + PostgreSQL)
- `frontend/` — SPA (Vite + TypeScript + Tailwind)
- `database/` — migraciones y seeds SQL
- `e2e/` — tests Playwright

## Puesta en marcha
1. Base de datos: `docker compose up -d db` (o un PostgreSQL local en `localhost:5432`).
2. Migraciones y seed:
   ```
   cd backend && npm install && npm run migrate
   psql -d conserjeria -f ../database/seeds/demo.sql
   ```
3. Backend: `cd backend && npm run dev`
4. Frontend: `cd frontend && npm install && npm run dev`

## Cuentas de demo (contraseña `Password123!`)
- Superadmin: `superadmin@demo.com`
- Gestor: `gestor@instituto.demo` / `gestor@gimnasio.demo`
- Cliente: `cliente@demo.com`

## Tests
- Backend: `cd backend && npm test` (unit + api + integración, requiere PostgreSQL).
- Frontend: `cd frontend && npm test`.
- E2E: `cd e2e && npm install && npx playwright install && npm test` (requiere stack en marcha).
