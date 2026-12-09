# Stack tecnológico y arquitectura del sistema

> Documento de referencia sobre los lenguajes, librerías, frameworks y bases de datos elegidos,
> junto con el diseño de la arquitectura.

---

## 1. Resumen del stack

| Capa | Tecnología |
|---|---|
| **Backend** | Node.js + **TypeScript** (strict) + **Express 5** + **pg** (PostgreSQL) |
| **Frontend** | **Vanilla TypeScript** + **Vite** + **Tailwind CSS 4** (SPA sin framework UI) |
| **Base de datos** | **PostgreSQL 16** (relacional, con migraciones SQL y seeds) |
| **Autenticación** | JWT (`jsonwebtoken`) + Google OAuth2 (`google-auth-library`) |
| **Validación** | **Zod** (esquemas de entrada y DTOs) |
| **Tests** | **Vitest** + **Supertest** (backend) · Vitest + **jsdom** (frontend) · **Playwright** (E2E) |
| **Tooling** | `tsx` (hot-reload), TypeScript, Vite, Docker Compose |

---

## 2. Lenguajes

- **TypeScript (strict, cero `any`)** en backend y frontend: tipado estático de extremo a extremo,
  con `strict: true` en ambos `tsconfig.json`. Los DTOs del backend y las interfaces del frontend se
  reflejan mutuamente.
- **SQL** (PostgreSQL) para el esquema, migraciones y consultas parametrizadas.
- **HTML + Tailwind (CSS)** para la interfaz.

---

## 3. Backend — Node + TypeScript + Express

### Librerías y su propósito

| Librería | Uso |
|---|---|
| `express` (v5) | Framework HTTP: routing, middleware, respuestas JSON |
| `pg` | Cliente PostgreSQL con `Pool`, consultas parametrizadas (`$1, $2…`) y transacciones |
| `zod` | Validación y tipado de payloads de entrada (schemas) y DTOs |
| `jsonwebtoken` | Firma y verificación de tokens JWT (stateless) |
| `bcryptjs` | Hash de contraseñas (cost 10) |
| `google-auth-library` | Verificación del `idToken` de Google OAuth2 |
| `cors` | Middleware CORS |
| `dotenv` | Carga de variables de entorno |
| `tsx` / `typescript` | Ejecución y compilación del TypeScript |

### Arquitectura por capas (vertical slices)

```
HTTP request
   │
   ▼
*.routes.ts        →  controlador puro: valida (Zod) + guardias de rol + delega al servicio (0 SQL)
   │
   ▼
*.service.ts       →  lógica de negocio: matching, DTOs, sanitización, transacciones
   │
   ▼
*.repository.ts    →  acceso a datos: SQL parametrizado, SIEMPRE filtrado por entidad_id
   │
   ▼
PostgreSQL
```

Cada recurso del dominio (`entidades`, `zonas`, `usuarios`, `perdidas`, `hallazgos`,
`coincidencias`, `reclamaciones`) es un **módulo vertical** con sus tres capas. Además:

- **`auth/`** — `auth.middleware.ts` (autenticación + `requireRole` + `requireTenantAccess`),
  `jwt.service.ts`, `auth.service.ts`, `googleAuth.service.ts`.
- **`db/`** — `pool.ts` (pool + `withTransaction`), `migrate.ts` (runner idempotente).
- **`dto/`** — contratos de entrada/salida y sanitizadores (p. ej. `aHallazgoPublico`).
- **`http/`** — jerarquía de errores (`UnauthorizedError`, `ForbiddenError`, `ConflictError`…) y
  manejador centralizado (incluye `ZodError → 400`).

### Patrones clave
- **Aislamiento multi-tenant** en el middleware `requireTenantAccess()` (GESTOR por JWT, CLIENTE por
  cabecera `X-Entidad-Id` + membresía, SUPERADMIN global).
- **Concurrencia** con `SELECT … FOR UPDATE` dentro de `withTransaction`.
- **Privacidad** en la capa DTO (`Omit<HallazgoEntity,'nota_privada'>`).

---

## 4. Frontend — Vanilla TypeScript + Vite + Tailwind

> **Prohibición explícita de frameworks UI** (React/Vue/Angular…): SPA 100 % TypeScript nativo.

### Estructura y responsabilidades (`frontend/src/`)

| Carpeta | Responsabilidad |
|---|---|
| `core/` | Router propio basado en **History API** (`router.ts`) con guardias de 3 roles; `state.ts` (sesión + entidad activa); `apiClient.ts` (wrapper `fetch` que inyecta `Authorization` y `X-Entidad-Id`); `rutas.ts` |
| `cliente/` · `gestor/` · `superadmin/` | Vistas completas por rol montadas por el router |
| `auth/` | Login, registro y login con Google |
| `components/` | Componentes UI reutilizables que devuelven `HTMLElement` (`ui.ts`, `formularios.ts`, `foto.ts`, `navbar.ts`…) |
| `services/` | Clientes HTTP (`entidades`, `zonas`, `usuarios`) |
| `types/` | Interfaces espejo de los DTOs del backend |
| `utils/` | Validación, formato de fechas, normalización de texto, catálogos |

### Librerías
- **Vite** (build + dev server), **Tailwind CSS 4** (estilos, vía `@tailwindcss/vite`).
- **Express** (solo como servidor estático del build en producción, `server.js`).
- `vitest` + `jsdom` para tests de componentes y lógica.

---

## 5. Base de datos — PostgreSQL

- **Esquema relacional** definido en `database/migrations/` (aplicadas por `migrate.ts` con tabla
  `schema_migrations`):
  - `001_initial_schema.sql` — tipos ENUM, tablas `entidades`, `zonas`, `usuarios`, `perdidas`,
    `hallazgos`, `reclamaciones`, índices y `UNIQUE (usuario_id, hallazgo_id)`.
  - `002_usuarios_entidades.sql` — membresía N:M.
  - `003_imagenes.sql` — columna `imagen` (idempotente).
- **Seeds** en `database/seeds/demo.sql` (cuentas y datos de demostración).
- **Integridad** mediante FKs, CHECKs (`GESTOR` requiere `entidad_id`) y `ON DELETE CASCADE/SET NULL`.
- **Todas las consultas parametrizadas** (`$1, $2…`) para evitar inyección SQL.

---

## 6. Testing

| Nivel | Tecnología | Cobertura |
|---|---|---|
| Unitario (backend) | Vitest + mocks (`vi.fn`/`vi.spyOn`) | Servicios, motor de matching, DTOs, JWT, validadores |
| API (backend) | Vitest + Supertest | Contratos HTTP, RBAC, aislamiento cross-tenant, fuga de `nota_privada` |
| Integración (backend) | Vitest + PostgreSQL real | CRUD, concurrencia `SELECT … FOR UPDATE`, rollback |
| Unitario (frontend) | Vitest + jsdom | Router/guardias, estado, componentes, servicios |
| E2E | Playwright | Flujos de 3 roles, permisos y ciclo completo |

---

## 7. Diseño de la arquitectura (visión global)

```
┌────────────────────────────────────────────────────────────────────┐
│  FRONTEND (Vercel) — Vanilla TS SPA                               │
│  core/router (guardias de rol) → vistas por rol → services/apiClient│
│            │  HTTP + JSON (Authorization + X-Entidad-Id)            │
└────────────┼───────────────────────────────────────────────────────┘
             ▼
┌────────────────────────────────────────────────────────────────────┐
│  BACKEND (Render) — Express 5                                     │
│  auth.middleware → routes (Zod) → services → repositories          │
│  · requireTenantAccess()  · DTOs sanitizados  · withTransaction    │
└────────────┼───────────────────────────────────────────────────────┘
             ▼
┌────────────────────────────────────────────────────────────────────┐
│  BASE DE DATOS (Neon PostgreSQL)                                  │
│  entidades · zonas · usuarios · usuarios_entidades                │
│  perdidas · hallazgos · reclamaciones · schema_migrations          │
└────────────────────────────────────────────────────────────────────┘
```

### Decisiones de diseño (el "por qué")
- **Multi-tenant con `entidad_id` en todas las tablas** en lugar de esquemas/BD separadas: simple,
  escalable a muchos clientes y con aislamiento garantizado por middleware + filtrado en repositorios.
- **Vanilla TypeScript en frontend**: cero dependencias de frameworks, control total y requisito
  explícito del proyecto (prohibidos React/Vue/etc.).
- **Router propio (History API)**: sin librerías de routing externas, con guardias de rol integradas.
- **DTOs como frontera de privacidad**: la sanitización ocurre en la capa de servicio/DTO, no en la UI.
- **Transacciones + bloqueo de fila** para la integridad del negocio (un solo dueño por objeto).
