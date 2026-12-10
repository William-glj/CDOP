# Proceso de IA

> Registro de trazabilidad de prompts (*Vibe Coding*). Cada prompt que genera o modifica código se anota al final siguiendo la plantilla definida en `AGENTS.md`.

## Desarrollador: William-glj - 2026-12-02 16:45  - Backend

---
Prompt: Vamos a iniciar la implementación de la **Fase 1: Esquema de Base de Datos y Núcleo del Dominio en el Backend** para el proyecto **Conserjería Digital** utilizando Node.js, TypeScript estricto (`strict: true`, cero `any`) y PostgreSQL (`pg`), respetando exactamente la estructura de carpetas ya existente en `backend/src/` (`auth/`, `coincidencias/`, `db/`, `hallazgos/`, `http/`, `perdidas/`, `reclamaciones/`).

### 1. Inspección Previa y Regla de Confirmación
Antes de escribir código, inspecciona `database/`, `backend/src/db/migrate.ts`, `backend/src/db/pool.ts`, `backend/src/http/errores.ts` y los archivos `*.repository.ts` / `*.routes.ts` / `*.service.ts` ya existentes:
- Si son *placeholders* vacíos o comentarios iniciales (`TODO`), **complétalos directamente** sin detenerte.
- Si alguno ya contiene lógica de negocio o definiciones implementadas, **detente y pregúntame antes de modificarlo** tal como exige `AGENTS.md`.

### 2. Modelo de Datos y Migración SQL (`database/` + `src/db/migrate.ts`)
Alineado con `src/db/migrate.ts`, define el esquema relacional en PostgreSQL con tipos enumerados (`ENUM`), claves foráneas, restricciones e índices para las 4 entidades:
1. **`usuarios`**: `id` (UUID/SERIAL), `nombre`, `email` (único), `password_hash` (nullable si usa Google), `google_id` (nullable, único), `rol` (`'ALUMNO' | 'CONSERJERIA'`), `creado_en`.
2. **`perdidas`**: `id`, `alumno_id` (FK -> `usuarios.id`), `categoria`, `descripcion`, `fecha_estimada`, `zonas_posibles` (`TEXT[]` o `JSONB`), `estado` (`'ABIERTA' | 'RESUELTA' | 'CERRADA'`, por defecto `'ABIERTA'`), `creado_en`.
3. **`hallazgos`**: `id`, `conserje_id` (FK -> `usuarios.id`), `categoria`, `descripcion_publica`, `nota_privada` (texto obligatorio solo visible para conserjería), `zona_encuentro`, `fecha_encuentro`, `estado` (`'EN_CUSTODIA' | 'RESERVADO' | 'ENTREGADO'`, por defecto `'EN_CUSTODIA'`), `creado_en`.
4. **`reclamaciones`**: `id`, `perdida_id` (FK -> `perdidas.id`), `hallazgo_id` (FK -> `hallazgos.id`), `alumno_id` (FK -> `usuarios.id`), `respuesta_verificacion`, `estado` (`'PENDIENTE' | 'APROBADA' | 'RECHAZADA'`, por defecto `'PENDIENTE'`), `fecha_aprobacion` (nullable), `fecha_entrega` (nullable), `creado_en`.

### 3. Entidades, DTOs y Capas del Backend (`backend/src/`)
Implementa el reflejo tipado de las entidades y completa las capas (`@Repository` -> `*.repository.ts`, `@Service` -> `*.service.ts`, `@Controller` -> `*.routes.ts`) respetando `src/http/errores.ts` para el manejo de excepciones HTTP:

1. **Entidades y DTOs (`src/dto/` y `src/types/`):**
   - Define interfaces estrictas para `UsuarioEntity`, `PerdidaEntity`, `HallazgoEntity` y `ReclamacionEntity`, junto con sus DTOs de entrada y salida.
   - **Regla Crítica de Privacidad:** Crea `HallazgoPublicoDTO` (`Omit<HallazgoEntity, 'nota_privada'>`) para el rol `ALUMNO`, y `HallazgoAdminDTO` (con todos los campos) exclusivo para `CONSERJERIA`.

2. **Capa de Repositorio (`hallazgos.repository.ts`, `perdidas.repository.ts`, `reclamaciones.repository.ts` y repositorio de usuarios en `auth/`):**
   - Completa las consultas SQL parametrizadas (`$1, $2...`) usando `src/db/pool.ts`.
   - En `reclamaciones.repository.ts`, implementa la operación transaccional con bloqueo de fila (`SELECT ... FOR UPDATE` sobre `hallazgos`) para garantizar que solo exista una reclamación aprobada por hallazgo.

3. **Capa de Servicio (`hallazgos.service.ts` [crear], `perdidas.service.ts` [crear], `reclamaciones.service.ts` [completar]):**
   - **Alumnado (`ALUMNO`):** Crear, listar y cerrar sus propias pérdidas (validando propiedad), consultar hallazgos/coincidencias sanitizados mediante `HallazgoPublicoDTO` (sin exponer jamás `nota_privada`), crear reclamaciones aportando prueba privada y consultar el estado de sus solicitudes.
   - **Conserjería (`CONSERJERIA`):** Registrar hallazgos con `nota_privada`, revisar reclamaciones comparando la respuesta del alumno con `nota_privada`, aprobar una reclamación (pasando hallazgo a `RESERVADO`, aprobando esa reclamación y rechazando automáticamente las demás pendientes del mismo hallazgo) o rechazarla, y confirmar la entrega física (pasando hallazgo a `ENTREGADO` y pérdida vinculada a `RESUELTA`).

4. **Capa de Controlador/Rutas (`hallazgos.routes.ts`, `perdidas.routes.ts`, `reclamaciones.routes.ts`):**
   - Conecta los *endpoints* REST en Express delegando toda la lógica a los servicios, aplicando validación de entrada, guardias de rol (`auth.middleware.ts`) y respuestas de error estandarizadas con `src/http/errores.ts`.

- **Tokens gastados:** ≈ 55.000 (estimado)
- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `database/migrations/001_initial_schema.sql`: esquema relacional completo (ENUMs, 4 tablas, FKs, CHECKs, índices, índice único de reclamación por par pérdida/hallazgo).
- `database/seeds/demo.sql`: seed con usuarios de demo (conserjería y alumno).
- `backend/src/types/entities.ts` (nuevo): entidades tipadas (`UsuarioEntity`, `PerdidaEntity`, `HallazgoEntity`, `ReclamacionEntity`) y tipos enumerados.
- `backend/src/dto/*.dto.ts` (nuevo): DTOs de entrada (schemas Zod) y salida; `HallazgoPublicoDTO`/`HallazgoAdminDTO` con sanitizador `aHallazgoPublico` que elimina `nota_privada`.
- `backend/src/config.ts`: carga de variables de entorno (port, DATABASE_URL, JWT_SECRET).
- `backend/src/db/pool.ts`: pool de PostgreSQL + helper transaccional `withTransaction` y tipo `DbClient`.
- `backend/src/db/migrate.ts`: runner de migraciones con tabla `schema_migrations` y detección de base ya inicializada.
- `backend/src/http/errores.ts`: jerarquía de errores HTTP y middleware centralizado de manejo de errores (incluye ZodError → 400).
- `backend/src/http/request.ts` (nuevo): helper `param` para extraer parámetros de ruta como string (Express 5).
- `backend/src/auth/jwt.service.ts` (nuevo): firma y verificación de JWT.
- `backend/src/auth/usuarios.repository.ts` (nuevo): acceso a datos de usuarios.
- `backend/src/auth/auth.service.ts`: register/login con bcrypt y JWT.
- `backend/src/auth/auth.middleware.ts`: middleware `autenticar` + guardia `requireRole`.
- `backend/src/auth/auth.routes.ts`: endpoints `/api/auth/registro` y `/api/auth/login`.
- `backend/src/perdidas/*` (repository/service/routes): CRUD de pérdidas con validación de propiedad.
- `backend/src/hallazgos/*` (repository/service/routes): registro de hallazgos y vistas pública/admin (sanitización de `nota_privada`).
- `backend/src/reclamaciones/*` (repository/service/routes): creación, revisión, aprobación transaccional con `FOR UPDATE`, rechazo y confirmación de entrega.
- `backend/src/coincidencias/*` (service/routes): motor de matching bidireccional pérdida↔hallazgo.
- `backend/src/app.ts`: configuración de Express (cors, json, rutas, 404 y manejador de errores).
- `backend/src/server.ts`: arranque del servidor HTTP.
- `backend/package.json` + `backend/package-lock.json`: dependencias añadidas (express, pg, zod, jsonwebtoken, bcryptjs, cors, dotenv + devDeps).

## Desarrollador: William-glj - 2026-12-02 18:01 - Backend

---
Prompt: Actúa como un arquitecto de software senior siguiendo estrictamente todas las reglas definidas en `AGENTS.md` (incluyendo la regla de inmutabilidad del código durante las pruebas y el registro obligatorio de este turno en `docs/promptsOrden.md`).

Estamos trabajando **exclusivamente en `backend/` y `database/`** (no toques nada de `frontend/`). Vamos a ejecutar la **Fase 2: Auditoría Completa MVC/CRUD, Cierre de Seguridad, Google OAuth2 y Suite Exhaustiva de Pruebas (Happy Path + Casos Negativos y Fallos Controlados)**.

---

### 1. Auditoría Previa de Arquitectura MVC, CRUDs y Datos Seed
Antes de escribir los tests, inspecciona todo `backend/src/` y `database/` y presenta un breve informe de verificación respondiendo a estos 3 puntos (y completando lo que falte antes de congelar el código):
1. **Controladores (`*.routes.ts`) y Modelos (`src/types/entities.ts` + `src/dto/*.dto.ts`):** Verifica que todas las rutas (`auth`, `perdidas`, `hallazgos`, `reclamaciones`, `coincidencias`) actúen como controladores puros (validación Zod + guardias de rol + delegación a servicio, sin SQL directo) y que todos los modelos y DTOs reflejen fielmente las tablas de PostgreSQL.
2. **Completitud de Repositorios y Servicios (`*.repository.ts` y `*.service.ts`):** Comprueba que cada entidad (`usuarios`, `perdidas`, `hallazgos`, `reclamaciones`) tiene implementadas y conectadas todas sus operaciones **CRUD** necesarias (`Create`, `Read` por ID y listados filtrados, `Update` de estado/campos y `Delete`/cierre lógico según reglas de negocio). Si falta algún método CRUD en algún repositorio, servicio o ruta, impleméntalo ahora.
3. **Muestra de Datos en Base de Datos (`database/seeds/demo.sql`):** Revisa `database/seeds/demo.sql` y asegúrate de que contiene una muestra de prueba completa y realista (al menos 2 alumnos, 1-2 cuentas de conserjería, varias pérdidas abiertas/cerradas, hallazgos en custodia con su `nota_privada` y alguna reclamación de ejemplo).

---

### 2. Ajustes de Seguridad y Trazabilidad
1. **Bloqueo de auto-registro como Conserjería:** Modifica `POST /api/auth/registro` (y su DTO de entrada) para que ignore o rechace cualquier campo `rol` enviado por el cliente y asigne siempre `'ALUMNO'`. Las cuentas `'CONSERJERIA'` solo existirán mediante `database/seeds/demo.sql` o inserción directa en base de datos.
2. **Autenticación con Google OAuth2:** Implementa `POST /api/auth/google` recibiendo el `idToken` de Google, verificándolo contra Google (`google-auth-library` o endpoint `tokeninfo`), vinculando o creando el usuario mediante `google_id` y `email` (con rol `'ALUMNO'`) y devolviendo el mismo JWT de sesión de la aplicación.
3. **Alineación de `AGENTS.md`:** Actualiza en `AGENTS.md` cualquier referencia a `docs/promptOrden.md` para que apunte exactamente a `docs/promptsOrden.md`.

---

### 3. Suite Exhaustiva de Pruebas del Backend (`backend/tests/`)
Una vez completados los pasos 1 y 2, **congela el código de producción** y crea los tres niveles de testing exigidos en `AGENTS.md` usando **Vitest** y **Supertest** (`strict: true`, cero `any`), cubriendo tanto los **flujos válidos (Happy Path)** como **pruebas de error, inserciones inválidas y fallos controlados**:

1. **`backend/tests/unit/` (Tests unitarios por clase/módulo + fallos controlados):**
   - **`auth.service.test.ts` & `jwt.service.test.ts`:** Registro válido, intento de escalada de privilegios a `CONSERJERIA`, login con contraseña incorrecta, usuario inexistente, token de Google inválido/expirado, y verificación/expiración/manipulación de firma en tokens JWT.
   - **`perdidas.service.test.ts`:** CRUD completo de pérdidas y fallos controlados: intento de leer, editar o cerrar una pérdida perteneciente a otro alumno (`ForbiddenError`), cerrar una pérdida ya cerrada o resuelta, y búsqueda de ID inexistente (`NotFoundError`).
   - **`hallazgos.service.test.ts`:** CRUD completo de hallazgos, verificación estricta de que `aHallazgoPublico` elimina `nota_privada`, y errores al intentar modificar o entregar un hallazgo inexistente o en estado inválido.
   - **`reclamaciones.service.test.ts`:** Creación válida, intento de reclamar una pérdida ajena, intento de reclamar un hallazgo que ya está `RESERVADO` o `ENTREGADO`, duplicado sobre el mismo par pérdida/hallazgo, intento de aprobar una reclamación ya rechazada/aprobada, y confirmar entrega sin aprobación previa.
   - **`coincidencias.service.test.ts`:** Motor de coincidencias bidireccional (prioridad por zona, compatibilidad de fechas, palabras clave y comportamiento controlado cuando no hay resultados o las listas están vacías).

2. **`backend/tests/api/` (Tests de controladores HTTP, validaciones Zod y RBAC con `Supertest`):**
   - **Pruebas de inserciones inválidas y payloads malformados (`400 Bad Request`):** Campos obligatorios vacíos o ausentes (`descripcion`, `nota_privada`, `respuesta_verificacion`), emails con formato inválido, contraseñas cortas, fechas con formato erróneo, tipos de datos incorrectos (números en lugar de strings, arrays vacíos en `zonas_posibles`) e intentos de inyección de campos extra no permitidos en los DTOs.
   - **Pruebas de errores de autenticación, autorización y estado (`401`, `403`, `404`, `409`):** Peticiones sin cabecera `Authorization`, con token malformado o expirado (`401`); un `ALUMNO` intentando acceder a rutas exclusivas de `CONSERJERIA` (`POST /hallazgos`, aprobar/rechazar/entregar reclamaciones) (`403`); solicitudes sobre UUIDs/IDs inexistentes (`404`) y conflictos de negocio (`409` al duplicar email en registro o duplicar reclamación).
   - **Auditoría de fuga de datos:** Inspección profunda de los JSON devueltos a un `ALUMNO` en todos los endpoints confirmando que `nota_privada` nunca viaja en la respuesta.

3. **`backend/tests/integration/` (Tests reales contra PostgreSQL + errores de integridad y concurrencia):**
   - **`crud-repositorios.integration.test.ts`:** CRUD completo de `usuarios`, `perdidas`, `hallazgos` y `reclamaciones`, además de fallos controlados en base de datos: violación de clave única (`email` o par `perdida_id` + `hallazgo_id`), violación de clave foránea (`alumno_id`, `perdida_id` o `hallazgo_id` inexistente), violación de `CHECK` en `usuarios` (sin `password_hash` ni `google_id`) y simulación de fallo intermedio en `withTransaction` verificando `ROLLBACK`.
   - **`concurrencia-aprobacion.integration.test.ts`:** Test real de concurrencia lanzando dos peticiones simultáneas (`Promise.all`) para aprobar dos reclamaciones distintas sobre un mismo hallazgo, verificando que el bloqueo `SELECT ... FOR UPDATE` permite exactamente una aprobación (`200`), rechaza la segunda (`409`) y deja las demás reclamaciones del hallazgo en estado `RECHAZADA`.

---

### Validación Final
Ejecuta `npm run build` y `npm test` dentro de `backend/` para confirmar que toda la compilación y el 100% de las pruebas (tanto casos de éxito como fallos controlados) pasan en verde, y registra este turno completo en `docs/promptsOrden.md`. al finalizar haz un analisis del esqueleto @backend\ y @database\ y haz una sugerencia.

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `AGENTS.md`: alineada la referencia de trazabilidad a `docs/promptsOrden.md`.
- `backend/src/auth/usuarios.repository.ts`: añadidos `findByGoogleId` y `vincularGoogleId` para OAuth2.
- `backend/src/auth/googleAuth.service.ts` (nuevo): verificación de `idToken` de Google vía `google-auth-library`.
- `backend/src/auth/auth.service.ts`: registro siempre `ALUMNO` (sin `rol` del cliente); nuevo `loginConGoogle`.
- `backend/src/auth/auth.routes.ts`: nuevo endpoint `POST /api/auth/google`.
- `backend/src/auth/jwt.service.ts`: `verificarToken` envuelve errores de `jwt.verify` en `UnauthorizedError`.
- `backend/src/dto/usuario.dto.ts`: `registroSchema` sin `rol` + `googleLoginSchema`.
- `backend/src/perdidas/*`: nuevo `actualizar` (repo) + `editarPerdida` (service) + `PATCH /:id` (ruta); `cerrarPerdida` solo cierra `ABIERTA`.
- `backend/src/coincidencias/coincidencias.service.ts`: añadida puntuación por compatibilidad de fechas.
- `backend/src/reclamaciones/reclamaciones.service.ts`: orden de bloqueo corregido (hallazgo → reclamación) para evitar deadlock en aprobaciones concurrentes.
- `database/seeds/demo.sql`: muestra completa (2 alumnos, 1 conserje, 3 pérdidas, 3 hallazgos, 1 reclamación).
- `backend/vitest.config.ts`, `backend/tsconfig.test.json`, `backend/tests/*`: suite completa (unit 72, api 35, integración 11 = 118 tests) + helpers y configuración.
- `backend/package.json`: añadidas `google-auth-library`, `supertest` y `@types/supertest`.

## Desarrollador: William-glj - 2026-12-04 16:36 - Backend + Frontend + Database

---
Prompt: Lee el nuevo fichero `@AGENTS.md` actualizado a la arquitectura Multi-Entidad (Multi-Tenant) con 3 roles (`SUPERADMIN`, `GESTOR`, `CLIENTE`).

Por la presente, **otorgo mi confirmación explícita** para modificar, renombrar y refactorizar las estructuras existentes del proyecto antiguo (`alumno` / `conserjeria`) para adaptarlas al nuevo esquema definido en `@AGENTS.md`.

Ejecuta la refactorización en este orden estricto:

### 1. Base de Datos (`database/`)
- Actualiza `schema.sql` (y migraciones/seeds si existen) para incorporar las tablas `entidades` y `zonas`.
- Actualiza la tabla `usuarios` para soportar los roles `'SUPERADMIN' | 'GESTOR' | 'CLIENTE'` y la clave foránea `entidad_id` (obligatoria para `GESTOR`, nula para `SUPERADMIN` y `CLIENTE`).
- Añade las claves foráneas `entidad_id` y `zona_id` en `perdidas` y `hallazgos`, y `entidad_id` en `reclamaciones`.
- Incluye en los seeds de prueba: 1 `SUPERADMIN`, 2 `entidades` distintas (ej. un Instituto y un Gimnasio) con sus propias `zonas`, 1 `GESTOR` asignado a cada entidad y 1 `CLIENTE`.

### 2. Backend (`backend/src/`)
- Actualiza `auth/` (`auth.middleware.ts`, `jwt.service.ts`) para soportar los 3 roles y crea el middleware `requireTenantAccess()` que garantice que un `GESTOR` o `CLIENTE` solo opere dentro de su `entidad_id` (permitiendo a `SUPERADMIN` acceso global).
- Crea los módulos verticales completos (`*.routes.ts`, `*.service.ts`, `*.repository.ts`, `dto/`) para los nuevos recursos `entidades` y `zonas`.
- Adapta los recursos existentes (`usuarios`, `perdidas`, `hallazgos`, `coincidencias`, `reclamaciones`) y sus DTOs para filtrar siempre por `entidad_id`, mantener el ocultamiento estricto de `nota_privada` frente a `CLIENTE` y conservar el bloqueo transaccional `SELECT ... FOR UPDATE` en aprobaciones.

### 3. Frontend (`frontend/src/`)
- Actualiza `src/types/entities.ts`, `src/core/state.ts`, `src/core/apiClient.ts` (enviando `X-Entidad-Id` cuando corresponda) y `src/core/router.ts` para proteger las rutas según los 3 roles.
- Crea los servicios HTTP `entidades.service.ts` y `zonas.service.ts`.
- Refactoriza las vistas por rol (`cliente/`, `gestor/`, `superadmin/`):
  - `SUPERADMIN`: panel global para crear/gestionar entidades, asignar gestores y supervisar/corregir registros.
  - `GESTOR`: panel de su entidad para gestionar sus `zonas`, registrar `hallazgos` y aprobar `reclamaciones`.
  - `CLIENTE`: selector de entidad activa, formulario de reporte con `ZonaSelector` dinámico y vista de hallazgos/reclamaciones.

### 4. Verificación y Trazabilidad
- Asegúrate de que `npm run build` compila sin errores de TypeScript (`strict: true`) tanto en `backend/` como en `frontend/`.
- Registra este prompt y el resumen de cambios en `docs/promptsOrden.md` siguiendo la plantilla de `@AGENTS.md`.

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `database/migrations/001_initial_schema.sql`: esquema multi-tenant con tablas `entidades` y `zonas`; `usuarios` con roles `SUPERADMIN/GESTOR/CLIENTE` + `entidad_id`; `perdidas`/`hallazgos` con `entidad_id`+`zona_id`; `reclamaciones` con `entidad_id` y `perdida_id` nullable; índices y `UNIQUE (usuario_id, hallazgo_id)`.
- `database/seeds/demo.sql`: 1 SUPERADMIN, 2 entidades (Instituto/Gimnasio) con 3 zonas cada una, 2 GESTOR, 2 CLIENTE, pérdidas/hallazgos/reclamaciones de ejemplo.
- `backend/src/types/entities.ts`: tipos `Rol` (3 roles), `EntidadEntity`, `ZonaEntity` y campos nuevos (`entidad_id`, `zona_id`, `usuario_id`, `gestor_id`).
- `backend/src/dto/*`: `usuario.dto.ts` (rol `CLIENTE`, `entidad_id` en público), nuevos `entidad.dto.ts` y `zona.dto.ts`; `perdida.dto.ts`/`hallazgo.dto.ts` con `zona_id`; `reclamacion.dto.ts` con `perdida_id` opcional.
- `backend/src/auth/jwt.service.ts`: `TokenPayload` con `entidadId`; validación de 3 roles.
- `backend/src/auth/auth.middleware.ts`: contexto `AuthContext` con `entidadId` + nuevo middleware `requireTenantAccess()` (GESTOR desde JWT, CLIENTE desde cabecera `X-Entidad-Id`, SUPERADMIN global).
- `backend/src/auth/usuarios.repository.ts`: `entidad_id`, `listar`, `listarPorEntidad`, `asignarEntidad`, `actualizarRol`.
- `backend/src/auth/auth.service.ts`: registro/login/Google siempre `CLIENTE`.
- `backend/src/entidades/*` (nuevo): CRUD de entidades + suspender/reactivar + gestión de gestores (asignar/revocar).
- `backend/src/zonas/*` (nuevo): CRUD de zonas + activar/desactivar con scoping por entidad.
- `backend/src/usuarios/*` (nuevo): listado de usuarios para SUPERADMIN.
- `backend/src/perdidas/*`, `hallazgos/*`, `reclamaciones/*`, `coincidencias/*`: adaptados a `entidad_id`/`zona_id`, scoping multi-tenant y conservando `SELECT ... FOR UPDATE`.
- `backend/src/app.ts`: montaje de routers `entidades`, `zonas`, `usuarios`.
- `frontend/src/core/state.ts` (renombrado desde `sesion.ts`): sesión + entidad activa del cliente.
- `frontend/src/core/apiClient.ts` (renombrado desde `api.ts`): inyección de `X-Entidad-Id` + soporte `DELETE`.
- `frontend/src/services/{entidades,zonas,usuarios}.service.ts` (nuevos).
- `frontend/src/cliente/*` (renombrado desde `alumno/`) + `entidades.ts` (selector de entidad).
- `frontend/src/gestor/*` (renombrado desde `conserjeria/`) + `zonas.ts` (gestor de zonas).
- `frontend/src/superadmin/panel.ts` (nuevo): gestión de entidades y gestores.
- `frontend/src/core/router.ts`, `core/rutas.ts`, `components/navbar.ts`, `components/formularios.ts` (ZonaSelector dinámico), `utils/*`: adaptados a 3 roles y zonas dinámicas.
- `docs/contrato-api.md`: contrato actualizado con los 3 roles y nuevos recursos.
- `backend/tests/*` y `frontend/tests/*`: suite actualizada a la arquitectura multi-tenant (roles, fixtures, headers `X-Entidad-Id`, aislamiento cross-tenant).

## Desarrollador: William-glj - 2026-12-04 17:23 - Backend + Frontend + Database + E2E

---
Prompt: Para finalizar con la implementación de la nueva versión finalia con este orden de tareas: 🔴 P0 — Validación en tiempo de ejecución (aún no ejecutado)
1. Tests API + integración del backend — actualizados pero no ejecutados (necesitan PostgreSQL).
- Acción: docker compose up -d db → cd backend && npm test. Verificaría 35+ tests API y los de integración/concurrencia.
2. Smoke test real de los 3 roles — solo he validado compilación + tests unitarios, no un arranque de pila completa.
- Acción: levantar db + backend + frontend, y probar manualmente: SUPERADMIN crea entidad/asigna gestor → GESTOR crea zonas/hallazgos → CLIENTE elige entidad, reporta pérdida y reclama.
🟠 P1 — Migración E2E (Playwright) — esto sí está roto y sin migrar
3. e2e/specs/permisos.spec.ts, devolucion.spec.ts, specs/helpers.ts y global-setup.ts siguen con roles/rutas viejos (alumno, conserjeria, /conserjeria/..., conserje@demo.edu, registrarAlumno, zona_encuentro, zonas_posibles).
- Además el seed demo.sql ya cambió las credenciales (ahora superadmin@demo.com, gestor@instituto.demo, cliente@demo.com).
- Acción: reescribir los specs a los flujos de 3 roles (con selector de entidad y X-Entidad-Id en la API).
🟠 P1 — Huecos de funcionalidad frente al prompt
4. SUPERADMIN "supervisar/corregir registros" — solo implementé crear/gestionar entidades y asignar/revocar gestores. No hay panel de supervisión de perdidas/hallazgos/reclamaciones globales.
- Acción: decidir alcance. Lo mínimo razonable: un listado de solo-lectura global (3 pestañas) con opción de corregir estado. O diferirlo.
5. GESTOR editar su entidad en la UI — el backend ya tiene PATCH /api/entidades/:id (gestor solo la suya), pero no hay pantalla.
- Acción: añadir una vista pequeña /gestor/entidad con el formulario de edición.
🟡 P2 — Decisiones abiertas (necesito tu visto bueno)
6. Renombrados del frontend (alumno/→cliente/, conserjeria/→gestor/, sesion.ts→state.ts, api.ts→apiClient.ts).
- Acción: mantenerlos (coherente con el nuevo AGENTS.md) o revertirlos a los nombres originales. Tú decides.
7. Migración SQL — reescribí 001_initial_schema.sql en vez de un 002 incremental.
- Acción: mantener (rama nueva, sin datos) o convertir en 002 con ALTER TABLE.
8. AGENTS.md canónico — me adjuntaste el antiguo (roles alumno/conserjeria), pero trabajé contra el nuevo que hay en OPMultiUsuario.
- Acción: confirmar cuál es el vigente. Si el antiguo sigue mandando, hay que revertir más cosas (roles, carpetas, nombres).
🟡 P2 — Git / entrega
9. Commitear la migración en op-multiusuario (conveniente en 1-2 commits: "database/backend" y "frontend") y git push.
🟢 P3 — Documentación / higiene
10. docs/documentoTecnico.md — aparece como eliminado en el working tree (era un placeholder vacío de 0 bytes; no recuerdo haberlo borrado). Acción: restaurarlo (archivo vacío) o rellenarlo con el diseño técnico multi-entidad.
11. README.md — dice "scaffold inicial / centros educativos"; desactualizado. Acción: actualizar a la plataforma multi-entidad.
12. Cosmético — nombre de paquete conserjeria-digital y nombre de BD conserjeria (solo nombres, no rompen nada). Acción: opcional renombrar.
🟢 P3 — Endurecimiento menor (opcional)
13. registrarHallazgo usa auth.entidadId! (aserto no-nulo). Un GESTOR sin entidad (caso borde, el CHECK de BD lo impide) daría 500 en vez de 403. Acción: añadir guardia explícita.
14. Algunas rutas de GESTOR (hallazgos, coincidencias) se apoyan en el entidadId del JWT sin pasar por requireTenantAccess(). Funciona, pero podría unificarse.

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `backend/src/auth/usuarios.repository.ts`: añadidos `promoverAGestor`/`degradarACliente` (actualización atómica rol+entidad).
- `backend/src/entidades/entidades.service.ts`: `asignarGestor`/`revocarGestor` usan los helpers atómicos (corrige violación del CHECK de GESTOR sin entidad).
- `backend/src/hallazgos/hallazgos.routes.ts`, `coincidencias/coincidencias.routes.ts`, `reclamaciones/reclamaciones.routes.ts`: añadido `requireTenantAccess()` a rutas de GESTOR/SUPERADMIN.
- `backend/src/perdidas/*`: `listarTodas` + `actualizarEstadoAdmin` + rutas `GET /admin` y `PATCH /:id/estado` (SUPERADMIN).
- `backend/src/hallazgos/*`: `actualizarEstadoAdmin` + ruta `PATCH /:id/estado`.
- `backend/src/reclamaciones/*`: `actualizarEstado` (repo) + `actualizarEstadoAdmin` (service) + ruta `PATCH /:id/estado`.
- `database/seeds/demo.sql`: UUIDs RFC 4122 válidos (zod v4 rechazaba los de versión 0).
- `backend/tests/helpers/testDb.ts`: slug único por entidad en `crearEntidadConZona`.
- `backend/tests/integration/concurrencia-aprobacion.integration.test.ts`: dos clientes compiten (unicidad `usuario_id + hallazgo_id`).
- `backend/tests/unit/fixtures.ts`: ENTIDAD/ZONA con UUIDs válidos.
- `frontend/src/core/apiClient.ts`: métodos `listarTodas`/`corregirEstado` para supervisión.
- `frontend/src/superadmin/supervision.ts` (nuevo): supervisión global (3 pestañas) con corrección de estado.
- `frontend/src/gestor/entidad.ts` (nuevo): edición de la entidad propia del gestor.
- `frontend/src/core/rutas.ts` y `components/navbar.ts`: rutas/enlaces `/admin/supervision` y `/gestor/entidad`.
- `e2e/specs/helpers.ts`, `permisos.spec.ts`, `devolucion.spec.ts`: reescritos a los flujos de 3 roles (selector de entidad + `X-Entidad-Id`).
- `e2e/specs/configuracion-entidad.spec.ts` (nuevo): SUPERADMIN crea entidad y asigna gestor; GESTOR crea zonas.
- `e2e/global-setup.ts`: comentario actualizado a las cuentas de demo multi-entidad.
- `docs/documentoTecnico.md`: restaurado con el diseño técnico multi-entidad.
- `README.md`: actualizado a la plataforma multi-entidad (roles, puesta en marcha, cuentas de demo).
- `git`: 2 commits en `op-multiusuario` (`refactor(backend,database)` y `refactor(frontend,e2e)`) + `git push`.

Validación final: backend 126 tests ✓, frontend 65 tests ✓, E2E Playwright 23 tests ✓, `npm run build` (backend y frontend) ✓ y smoke test de 3 roles (16 pasos) ✓.

## Desarrollador: William-glj - 2026-12-07 12:29 - Backend + Frontend + Database + E2E

---

Prompt: Siguiendo estrictamente las convenciones y arquitectura definidas en @AGENTS.md, restringe el acceso de los clientes para que solo puedan visualizar y operar en las entidades a las que están vinculados, eliminando el acceso global actual.

Implementa un modelo de membresía múltiple (N:M) con estos requisitos:

Base de datos: Crea una tabla intermedia usuarios_entidades (con usuario_id, entidad_id y timestamps) para gestionar la relación entre clientes y entidades. Añade las migraciones y actualiza los modelos/esquemas correspondientes.

Backend (Seguridad y Consultas): Implementa una validación de permisos (middleware/guard) en todos los endpoints de servicios y entidades para verificar que el usuario_id autenticado pertenece a la entidad_id solicitada (devolviendo 403 Forbidden si no tiene acceso). Filtra los listados para devolver únicamente sus entidades asignadas.

Frontend: Actualiza el selector de entidades del cliente para que muestre exclusivamente las entidades asociadas a su cuenta y gestiona la redirección o estado vacío si no tiene ninguna asignada.

Tests: Añade o actualiza las pruebas necesarias para validar que un cliente no puede acceder a recursos de entidades ajenas.

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `database/migrations/002_usuarios_entidades.sql` (nuevo): tabla intermedia `usuarios_entidades` (PK `usuario_id, entidad_id`, FKs `ON DELETE CASCADE`, `creado_en`, índice por `entidad_id`).
- `database/seeds/demo.sql`: inserciones de membresía de los clientes de demo (cliente@demo.com vinculado a Instituto y Gimnasio; marta@demo.com al Gimnasio).
- `backend/src/types/entities.ts`: nueva interfaz `UsuarioEntidadEntity`.
- `backend/src/entidades/membresias.repository.ts` (nuevo): `pertenece`, `listarEntidadesDeUsuario`, `listarClientesDeEntidad`, `asignar` (idempotente) y `revocar`.
- `backend/src/auth/auth.middleware.ts`: `requireTenantAccess()` ahora es asíncrono y, para `CLIENTE`, verifica la membresía (`pertenece`) de la cabecera `X-Entidad-Id` → `403` si no está vinculado.
- `backend/src/entidades/entidades.service.ts`: `listarActivas(usuarioId)` filtra por membresía; nuevos `listarClientes`, `asignarCliente` y `revocarCliente`.
- `backend/src/entidades/entidades.routes.ts`: `GET /activas` usa el usuario autenticado; nuevos endpoints `GET/POST /:id/clientes` y `DELETE /:id/clientes/:usuarioId` (SUPERADMIN).
- `frontend/src/services/entidades.service.ts`: métodos `clientes`, `asignarCliente`, `revocarCliente`.
- `frontend/src/cliente/entidades.ts`: estado vacío actualizado ("no tienes ninguna entidad asignada").
- `frontend/src/superadmin/panel.ts`: sección "Gestionar clientes" por entidad (vincular/desvincular).
- `e2e/specs/helpers.ts`: `registrarCliente` vincula la cuenta nueva a "Instituto Demo" (vía API como SUPERADMIN) antes de elegir entidad.
- `e2e/global-setup.ts`: aplica migraciones pendientes (réplica de `migrate.ts` con `schema_migrations`) antes del seed.
- `backend/tests/helpers/api.ts` y `testDb.ts`: el contexto de API vincula al cliente con la entidad; `limpiarTablas` trunca también `usuarios_entidades`.
- `backend/tests/api/membresias.api.test.ts` (nuevo): 10 tests de membresía N:M (selector filtrado, 403 cross-entidad, 403 sin membresía, asignar/revocar por SUPERADMIN, rechazo de GESTOR como cliente).
- `docs/contrato-api.md` y `docs/documentoTecnico.md`: documentado el modelo de membresía y los nuevos endpoints.

Validación final: backend 136 tests ✓ (10 nuevos), frontend 65 tests ✓, `npm run build` (backend y frontend) ✓.

## Desarrollador: William-glj - 2026-12-10 16:19 - Git + Frontend

---

Prompt: Dices que op-multi usuario esta al día en todo no? con la nueva version? si eso es asi portea o guarda op-multi usuario en master para que ambas esten al día

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `master` (rama): merge de `op-multiusuario` que porta el estilo visual Aurora al frontend (24 archivos: `index.html`, `styles.css`, `auth/*`, `cliente/*`, `gestor/*`, `superadmin/*`, `components/*` y `utils/*`).
- `docs/deep-dive-aprobacion-concurrente.md`: eliminado (confirmado por el desarrollador).

## Desarrollador: William-glj - 2026-12-10 16:41 - Backend + Frontend + Database + E2E

---

Prompt: Es muy importante que los test se respeten, la estructura y objetos establecidos anteriormente también como dicta @AGENTS.md. Aplica estos cambios con la mayor delicadeza sin romper funcionalidades ya existentes, mejor añadir nuevas. Tres mejoras en Superadmin y Gestor:
1) Eliminación de registros para Superadmin (vista "Supervisión"): botón/icono de Eliminar con modal de confirmación en las pestañas Pérdidas, Hallazgos y Reclamaciones, gestionando en cascada sus reclamaciones/vínculos para no dejar registros huérfanos.
2) Mostrar el nombre del usuario en "Posibles dueños" (vista Hallazgos del Gestor): añadir el nombre completo del cliente que reportó cada pérdida coincidente.
3) Identificación del reclamante y cálculo combinado de coincidencia (vista "Revisar reclamación" del Gestor): mostrar el nombre del usuario reclamante y combinar en la barra dos factores (coincidencia de palabras nota privada↔respuesta + puntos de compatibilidad objeto↔pérdida) con desglose visual.

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `backend/src/{perdidas,hallazgos,reclamaciones}/*.repository.ts`: nuevo método `eliminar(id)` (DELETE parametrizado; el borrado en cascada lo resuelve la BD con ON DELETE CASCADE/SET NULL).
- `backend/src/{perdidas,hallazgos,reclamaciones}/*.service.ts`: nuevos `eliminarPerdida`, `eliminarHallazgo`, `eliminarReclamacion` (404 si no existe).
- `backend/src/{perdidas,hallazgos,reclamaciones}/*.routes.ts`: nuevo `DELETE /:id` restringido a `SUPERADMIN`.
- `backend/src/auth/usuarios.repository.ts`: nuevo `listarNombres(ids)` para enriquecer listados sin N+1.
- `backend/src/coincidencias/coincidencias.service.ts`: `CoincidenciaPerdidaDTO` añade `usuarioNombre`; `coincidenciasParaHallazgo` enriquece con el nombre del cliente.
- `backend/src/dto/reclamacion.dto.ts`: `ReclamacionDetalleDTO` añade `reclamante` y `puntuacionCompatibilidad` (nuevo `ReclamanteDTO`).
- `backend/src/reclamaciones/reclamaciones.service.ts`: `obtenerDetalle` devuelve el nombre del reclamante y los puntos de compatibilidad (reutiliza `calcularPuntuacion`).
- `frontend/src/types/entities.ts`: nuevas interfaces `Reclamante`, y campos en `ReclamacionDetalle` y `CoincidenciaPerdida`.
- `frontend/src/core/apiClient.ts`: nuevos métodos `eliminar` para pérdidas, hallazgos y reclamaciones.
- `frontend/src/components/iconos.ts`: nuevo icono `papelera`.
- `frontend/src/superadmin/supervision.ts`: botón "Eliminar" por fila con modal nativo de confirmación y recarga tras borrar.
- `frontend/src/gestor/hallazgos.ts`: muestra el nombre del cliente en cada "posible dueño".
- `frontend/src/gestor/devoluciones.ts`: muestra el nombre del reclamante y la barra combinada (nota privada + compatibilidad) con desglose.
- `frontend/src/utils/texto.ts`: nuevo `calcularCoincidenciaCombinada` + `PUNTUACION_COMPATIBILIDAD_REFERENCIA`.
- Tests: `backend/tests/api/eliminacion.api.test.ts` (nuevo, 5 casos: borrado, cascada, 404, 403); tests unitarios actualizados (coincidencias, reclamaciones, pérdidas, hallazgos); `frontend/tests/{utils,vistas}.test.ts`; `e2e/specs/devolucion.spec.ts`.

Validación final: backend 161 tests ✓ (85 unit + 64 api + 12 integration), frontend 79 tests ✓, `npm run build` (backend y frontend) ✓.

## Desarrollador: William-glj - 2026-12-10 16:41 - Frontend

---

Prompt: Donde veas más conveniente, dentro del frontend o en otra una aparte que puedes bautizar con la carpeta /presentación haz una página html siguiendo la misma estetica del proyecto para explicar todo  el proyecto de forma más visual y un tanto resumida como si fueras un profesor: importante en esa presentación -> Explicar backend ->Fronten -> DB ->Test y E2E. También añadir unos ligeros esquemas o flujos de funcionamiento de los tres flujos de usuario como superadmin, gestor y cliente. Aviso, hay otro agente escribiendo ahora mismo puedes leer los archivos presentes pero solo centrate en crear la presentacion index.html y nada más.

- **Modelo del agente:** deepseek/deepseek-v4-pro (DeepSeek V4 Pro)

---

Resumen de los archivos modificados y de los cambios generados:
- `presentacion/index.html`: página de presentación HTML autocontenida con la estética "Aurora" del proyecto (fondo con degradados suaves, tarjetas de cristal esmerilado, violeta de marca y tipografía Manrope). Explica de forma visual y resumida: idea general, arquitectura de 3 capas (Frontend → Backend → PostgreSQL), backend (capas routes→service→repository, JWT/RBAC, motor de coincidencias, privacidad de nota_privada), frontend (SPA vanilla TS + Vite + Tailwind, router por roles), base de datos (tablas y relaciones), testing (unit/API/integración/E2E) y los tres flujos de usuario (SUPERADMIN, GESTOR, CLIENTE) con esquemas paso a paso.


