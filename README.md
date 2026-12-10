# Objetos Perdidos · Plataforma Multi-Entidad (SaaS)

[![CI](https://github.com/William-glj/CDOP/actions/workflows/ci.yml/badge.svg)](https://github.com/William-glj/CDOP/actions/workflows/ci.yml)

Plataforma **multi-tenant** para gestionar objetos perdidos y hallazgos de múltiples organizaciones
(institutos, gimnasios, empresas, eventos) de forma **totalmente aislada** entre sí.

---

## 1. Descripción general y características

Cada organización ("entidad") opera su propio espacio de objetos perdidos con sus propias zonas,
usuarios y registros, sin ver jamás los datos de otra entidad. La plataforma cubre el ciclo completo:
reportar una pérdida → encontrar coincidencias → reclamar un objeto → verificar la propiedad → entregar.

### Roles (RBAC de 3 niveles)
- **SUPERADMIN** — acceso global a todas las entidades: crea/suspende entidades, asigna o revoca
  gestores, vincula clientes y supervisa/corrige cualquier registro.
- **GESTOR** — limitado a su `entidad_id`: configura su entidad, crea zonas, registra hallazgos
  (incluida la `nota_privada` de verificación) y aprueba/rechaza reclamaciones.
- **CLIENTE** — usuario final: elige su entidad activa, reporta pérdidas, consulta los objetos
  encontrados (vista pública) y reclama los que cree suyos.

### Características destacadas
- **Aislamiento multi-tenant estricto**: todo registro cuelga de `entidad_id`; un GESTOR o CLIENTE
  solo puede operar dentro de su entidad (cabecera `X-Entidad-Id` / JWT). Un gestor de la entidad A
  recibe `403/404` ante datos de la entidad B.
- **Privacidad por diseño**: la `nota_privada` del gestor (detalle que solo conoce el dueño) **nunca**
  se serializa hacia el rol CLIENTE (sanitizador `aHallazgoPublico` en la capa de DTO).
- **Motor de coincidencias bidireccional**: empareja pérdidas ↔ hallazgos dentro de la misma entidad
  puntuando por categoría, zona, fecha y palabras de la descripción.
- **Concurrencia controlada**: solo **una** reclamación puede quedar aprobada por hallazgo; la
  aprobación usa `SELECT … FOR UPDATE` en transacción y rechaza automáticamente el resto de
  reclamaciones pendientes del mismo objeto.
- **Autenticación**: JWT (stateless) + Google OAuth2, contraseñas con `bcrypt`.
- **Membresía N:M**: un cliente puede pertenecer a varias entidades (`usuarios_entidades`).
- **Alta por código o QR**: cada centro tiene un código de invitación (`XXXX-XXXX`, derivado con HMAC
  del id y el slug, sin tablas nuevas) y un **cartel A4 imprimible con QR**. Al escanearlo, el cliente
  se une al centro; si no había iniciado sesión, pasa por el login y vuelve solo.
- **Panel de estadísticas** (gestor y superadmin): tasa de devolución, tiempo medio hasta la entrega,
  objetos con más de 30 días en custodia, actividad de las últimas 8 semanas, reparto por categoría,
  zona y estado, y comparativa entre entidades. Gráficos nativos (sin librerías) con tooltip por ratón
  y teclado y vista en tabla.
- **Entidad suspendida de verdad**: su gestor y sus clientes no pueden operar (`403` con
  `codigo: ENTIDAD_SUSPENDIDA`) y la interfaz muestra un aviso claro.
- **Seguridad HTTP**: cabeceras con `helmet`, límite de 10 intentos fallidos de login cada 15 minutos
  (por IP y email), validación del UUID de `X-Entidad-Id` y errores de PostgreSQL traducidos a `400`/`409`.
- **Accesible (WCAG 2.2 AA)**: contraste AA, navegación completa por teclado, encabezados ordenados y
  nombres accesibles, verificados con axe-core en cada pantalla mediante un test E2E.
- **Integración continua**: GitHub Actions comprueba tipos, ejecuta los tests de backend, frontend y
  E2E y compila el frontend en cada push y pull request.

### Capturas

| Cliente: objetos encontrados | Gestor: revisar una reclamación |
|---|---|
| ![Catálogo de objetos encontrados](docs/capturas/cliente-hallazgos.jpg) | ![Revisión de una reclamación con la nota privada](docs/capturas/gestor-revision.jpg) |
| **Gestor: estadísticas** | **Superadmin: comparativa entre entidades** |
| ![Panel de estadísticas del gestor](docs/capturas/gestor-estadisticas.jpg) | ![Panel de estadísticas del superadmin](docs/capturas/admin-estadisticas.jpg) |
| **Cartel con QR para unirse** | **Móvil** |
| ![Cartel imprimible con el código QR del centro](docs/capturas/cartel-qr.jpg) | ![Vista móvil del cliente y del gestor](docs/capturas/movil.jpg) |

---

## 2. Configuración y despliegue en entorno local

### Requisitos
- **Node.js** ≥ 22.12 (compruébalo con `node -v`). La suite del backend usa Vitest 5, y Vite 7 no arranca con Node 18 ni con un Node 20 antiguo.
- **Docker Desktop**, para la base de datos. También vale **PostgreSQL** 16 instalado en `localhost:5432` (opción B, abajo).

### Pasos

Los comandos son los mismos en macOS, Linux y Windows (PowerShell o cmd).

```bash
# 1) Clonar el repositorio
git clone https://github.com/William-glj/CDOP.git
cd CDOP

# 2) Base de datos. La primera vez, Docker crea las tablas con las migraciones.
docker compose up -d db

# 3) Backend: dependencias y migraciones pendientes
cd backend
npm install
npm run migrate

# 4) Datos de demo: centros, cuentas y objetos con fotos. Sin ellos no hay con qué entrar.
docker compose cp ../database/seeds/demo.sql db:/tmp/demo.sql
docker compose exec db psql -U postgres -d conserjeria -f /tmp/demo.sql

# 5) Arrancar el backend (http://localhost:4000)
npm run dev

# 6) En otra terminal, desde la carpeta CDOP: arrancar el frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173 y entra con `gestor@instituto.demo`, `cliente@demo.com` o `superadmin@demo.com`. La contraseña de todas es `Password123!`.

**Opción B, con PostgreSQL instalado en local:**
1. Crea la base `conserjeria`, con usuario y contraseña `postgres`.
2. Sáltate el paso 2.
3. En el paso 4, carga los datos con `psql -h localhost -U postgres -d conserjeria -f ../database/seeds/demo.sql`.

**Variables de entorno (opcionales):** sin ningún `.env`, el backend y el frontend ya usan los valores locales de arriba. Créalos solo si necesitas cambiar algo.

`backend/.env`:
```env
PORT=4000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/conserjeria
JWT_SECRET=cambiar-este-secreto
# INVITACION_SECRET=otro-secreto          # firma los códigos de invitación (por defecto, JWT_SECRET)
# CORS_ORIGINS=https://cdop.vercel.app    # orígenes permitidos, separados por comas (por defecto, todos)
```

`frontend/.env`:
```env
VITE_API_URL=http://localhost:4000
```

### Si algo no funciona

| Síntoma | Solución |
|---|---|
| `Cannot find package 'helmet'` o `Failed to resolve import "qrcode-generator"` después de un `git pull` | Hay dependencias nuevas: ejecuta `npm install` en `backend` y en `frontend`. |
| No se puede entrar con las cuentas de demo | Faltan los datos de demo: repite el paso 4. |
| `relation … does not exist` o `column … does not exist` | La base de Docker se creó con un esquema anterior. Ejecuta `docker compose down -v`, que borra solo los datos locales, y vuelve a empezar desde el paso 2. |
| `port is already allocated` o `Ports are not available` al levantar la base, o `password authentication failed` | Hay otro PostgreSQL ocupando el puerto 5432. Páralo o usa la opción B. |
| Vite no arranca, o aparecen avisos `EBADENGINE` en `npm install` | La versión de Node es demasiado antigua: instala Node 22 LTS. |
| La web carga pero no muestra datos | Comprueba que el backend está arrancado. Si existe `frontend/.env`, debe apuntar a `http://localhost:4000` y no a producción. |

> Nota: `npm run migrate` es idempotente (tabla `schema_migrations`) y detecta si la base ya fue
> inicializada por `docker-entrypoint-initdb.d` para no duplicar las migraciones.

### Scripts útiles

| Comando | Dónde | Descripción |
|---|---|---|
| `npm run dev` | backend / frontend | Servidor de desarrollo con hot-reload |
| `npm run build` | backend / frontend | Compilación estricta (TypeScript) |
| `npm test` | backend / frontend | Suite de tests (Vitest) |
| `npm run migrate` | backend | Aplica migraciones SQL pendientes |
| `db:up` / `db:down` | raíz | Levanta / detiene la BD con Docker |

---

## 3. URLs de despliegue en producción

| Componente | URL pública | Tecnología / host |
|---|---|---|
| **Frontend (SPA)** | https://cdop.vercel.app | Vite + Vanilla TypeScript (Vercel) |
| **Backend (API)** | https://cdop.onrender.com | Node + Express (Render) |
| **Base de datos** | *(sin URL pública — acceso interno)* | PostgreSQL (Neon, project `autumn-term-61995972`) |

La base de datos no se expone públicamente: el backend se conecta mediante la variable `DATABASE_URL`
(connection string de Neon). El frontend consume la API vía `VITE_API_URL`.

---

## 4. Proceso de Vibe Coding y prompts / ficheros de instrucciones clave

### Qué es el "Vibe Coding" en este proyecto
El desarrollo se realiza de forma **dirigida por prompts en lenguaje natural**: se describe la
funcionalidad o la tarea y el agente de IA genera/modifica el código respetando unas reglas de
proyecto muy estrictas. El proceso es **trazable**: cada prompt que toca código queda registrado.

### Ficheros de instrucciones clave
- **`AGENTS.md`** — reglas y contexto del proyecto (arquitectura por capas, aislamiento multi-tenant,
  privacidad de `nota_privada`, concurrencia, prohibición de frameworks UI, TypeScript estricto sin
  `any`, **confirmación obligatoria antes de modificar estructuras existentes**, inmutabilidad del
  código durante las pruebas, y registro de trazabilidad).
- **`docs/promptsOrden.md`** — **registro de trazabilidad** (*Vibe Coding*): cada prompt ejecutado que
  genera o modifica código se anota al final siguiendo una plantilla fija (desarrollador, fecha, zona,
  prompt íntegro, modelo del agente y resumen de archivos/cambios).
- **`docs/contrato-api.md`** — contrato de la API REST (recursos, endpoints, roles, DTOs).
- **`docs/documentoTecnico.md`** — diseño técnico multi-entidad (modelo de datos, aislamiento, seguridad).

### Plantilla de trazabilidad (`docs/promptsOrden.md`)
```markdown
## Desarrollador: <dev> - <fecha> - <zona (Backend/Frontend/...)>

---
Prompt: <prompt íntegro enviado>

- **Modelo del agente:** <modelo>

---

Resumen de los archivos modificados y de los cambios generados:
- `<ruta/archivo>`: <resumen del cambio>
```

### Prompts / fases clave del proyecto
1. **Fase 1 — Esquema y núcleo del dominio**: definición del modelo relacional (ENUMs, tablas, FKs,
   índices) y las capas `repository → service → routes` del backend, con `HallazgoPublicoDTO` para
   ocultar `nota_privada`.
2. **Fase 2 — Auditoría, seguridad y tests**: bloqueo del auto-registro como gestor, Google OAuth2,
   suite exhaustiva (unit + API + integración) con casos de error y concurrencia.
3. **Refactor a multi-entidad**: migración de `alumno/conserjeria` a `SUPERADMIN/GESTOR/CLIENTE`,
   tablas `entidades`/`zonas`, middleware `requireTenantAccess()` y módulos verticales nuevos.
4. **Finalización y endurecimiento**: supervisión global del SUPERADMIN, edición de entidad del gestor,
   migración de tests E2E y validación completa (backend 126 + frontend 65 + E2E 23 tests).
5. **Membresía N:M**: tabla `usuarios_entidades` para restringir el acceso del cliente solo a sus
   entidades vinculadas (con `403` cross-entidad).
6. **Mejoras para la presentación**: bloqueo real de entidades suspendidas, cabeceras de seguridad y
   límite de intentos de login, alta por código/QR con cartel imprimible, panel de estadísticas, datos
   de demo con fotos, accesibilidad WCAG 2.2 AA verificada con axe e integración continua.

---

## Estructura del repositorio
- `backend/` — API REST (Node + TypeScript + Express 5 + PostgreSQL), arquitectura por capas
  (`*.routes.ts` → `*.service.ts` → `*.repository.ts`).
- `frontend/` — SPA (Vite + Vanilla TypeScript + Tailwind), router propio basado en History API,
  modularizado por rol (`cliente/`, `gestor/`, `superadmin/`).
- `database/` — migraciones SQL (`migrations/`) y seeds (`seeds/demo.sql`).
- `e2e/` — tests end-to-end con Playwright.
- `docs/` — documentación técnica y trazabilidad de prompts.
- `presentacion/` — material de la exposición: `index.html` es una página-resumen del proyecto y
  `diapositivas/index.html` son las diapositivas (se abren en el navegador, sin conexión:
  ← → para avanzar, número + Intro para saltar, F para pantalla completa).

## Cuentas de demo (contraseña `Password123!`)
- Superadmin: `superadmin@demo.com`
- Gestor: `gestor@instituto.demo` / `gestor@gimnasio.demo`
- Cliente: `cliente@demo.com`

## Tests
- Backend: `cd backend && npm test` — 188 tests (unit + API + integración; requiere PostgreSQL).
- Frontend: `cd frontend && npm test` — 99 tests (Vitest + jsdom).
- E2E: `cd e2e && npm install && npx playwright install && npm test` — 29 tests de flujos completos y
  de accesibilidad (axe-core, WCAG 2.2 AA). Requiere PostgreSQL; Playwright arranca el backend y el
  frontend si no están ya en marcha.
  - Si la app ya está en marcha, los E2E reutilizan ese backend y escriben en su base de datos (crean
    centros, objetos y reclamaciones de prueba). Para no tocar los datos de la demo, para el backend
    y lánzalos contra una base aparte:

    ```bash
    docker compose exec db createdb -U postgres conserjeria_e2e   # solo la primera vez
    cd e2e && DATABASE_URL=postgres://postgres:postgres@localhost:5432/conserjeria_e2e npm test
    ```
- CI: `.github/workflows/ci.yml` ejecuta las tres suites en cada push y pull request.
