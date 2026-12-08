# Documento técnico — Plataforma Multi-Entidad de Objetos Perdidos

## Visión general
Plataforma multi-tenant (SaaS) para gestionar objetos perdidos y hallazgos de múltiples organizaciones (institutos, gimnasios, empresas, eventos) de forma aislada.

## Roles (RBAC)
- **SUPERADMIN** — acceso global: crea/gestiona entidades, asigna o revoca gestores y supervisa/corrige registros.
- **GESTOR** — scoped a una `entidad_id`: gestiona zonas, registra hallazgos (con `nota_privada`) y aprueba/rechaza reclamaciones.
- **CLIENTE** — usuario final: selecciona una entidad activa, reporta pérdidas, consulta hallazgos y crea reclamaciones.

## Modelo de datos
- `entidades` — organizaciones (`id`, `nombre`, `tipo`, `slug`, `activa`).
- `zonas` — lugares dentro de una entidad (`entidad_id` FK, `nombre`).
- `usuarios` — `rol` (`SUPERADMIN|GESTOR|CLIENTE`), `entidad_id` (obligatoria para GESTOR).
- `usuarios_entidades` — membresía N:M entre `CLIENTE` y `entidades` (`usuario_id`, `entidad_id`, `creado_en`).
- `perdidas` / `hallazgos` — `entidad_id` + `zona_id`; `hallazgos.nota_privada` confidencial.
- `reclamaciones` — `entidad_id`, `perdida_id` (nullable), `hallazgo_id`, `usuario_id`.

## Aislamiento multi-tenant
- El GESTOR lleva su `entidad_id` en el JWT; el CLIENTE envía la entidad activa en la cabecera `X-Entidad-Id`.
- `requireTenantAccess()` resuelve la entidad sobre la que puede operar cada usuario (SUPERADMIN global) y, para el CLIENTE, verifica que esté vinculado a esa entidad mediante `usuarios_entidades` (403 si no lo está).
- Todas las consultas de GESTOR/CLIENTE se filtran por `entidad_id` (un gestor de la entidad A recibe 403/404 ante datos de la entidad B).
- El selector de entidades del cliente (`GET /api/entidades/activas`) devuelve únicamente las entidades a las que está vinculado.

## Seguridad y concurrencia
- `nota_privada` nunca se serializa hacia CLIENTE (sanitizador `aHallazgoPublico`).
- La aprobación de una reclamación bloquea la fila del hallazgo (`SELECT ... FOR UPDATE`) y rechaza el resto de reclamaciones pendientes del mismo hallazgo.

## Stack
- Backend: Node + TypeScript (strict) + Express 5 + `pg` (PostgreSQL).
- Frontend: Vanilla TypeScript + Vite + Tailwind (SPA con router propio basado en History API).
- Tests: Vitest (+ Supertest) en backend; Vitest + jsdom en frontend; Playwright en `e2e/`.
