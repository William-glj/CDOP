# Contrato de la API

> Resumen de los endpoints de la API multi-entidad (multi-tenant).

## Autenticación

| Método | Ruta              | Rol       | Descripción |
|--------|-------------------|-----------|-------------|
| POST   | `/api/auth/registro` | público | Registro de cliente (el rol se asigna siempre `CLIENTE`). |
| POST   | `/api/auth/login`    | público | Login con email + contraseña (devuelve JWT). |
| POST   | `/api/auth/google`   | público | Login con `idToken` de Google. |

El JWT lleva `sub`, `email`, `rol` (`SUPERADMIN | GESTOR | CLIENTE`) y `entidadId` (solo para GESTOR).

## Entidades

| Método | Ruta                          | Rol                        | Descripción |
|--------|-------------------------------|----------------------------|-------------|
| GET    | `/api/entidades/activas`      | CLIENTE                    | Entidades activas **a las que el cliente está vinculado** (membresía). |
| GET    | `/api/entidades/mi`           | GESTOR                     | Entidad propia del gestor. |
| GET    | `/api/entidades`              | SUPERADMIN                 | Todas las entidades. |
| POST   | `/api/entidades`              | SUPERADMIN                 | Crear entidad. |
| GET    | `/api/entidades/:id`          | SUPERADMIN, GESTOR         | Detalle (gestor solo la suya). |
| PATCH  | `/api/entidades/:id`          | SUPERADMIN, GESTOR         | Actualizar. |
| POST   | `/api/entidades/:id/suspender`| SUPERADMIN                 | Suspender. |
| POST   | `/api/entidades/:id/reactivar`| SUPERADMIN                 | Reactivar. |
| GET    | `/api/entidades/:id/gestores` | SUPERADMIN                 | Gestores de la entidad. |
| POST   | `/api/entidades/:id/gestores` | SUPERADMIN                 | Asignar gestor (`{ usuario_id }`). |
| DELETE | `/api/entidades/:id/gestores/:usuarioId` | SUPERADMIN  | Revocar gestor. |
| GET    | `/api/entidades/:id/clientes` | SUPERADMIN                 | Clientes vinculados a la entidad. |
| POST   | `/api/entidades/:id/clientes` | SUPERADMIN                 | Vincular cliente (`{ usuario_id }`). |
| DELETE | `/api/entidades/:id/clientes/:usuarioId` | SUPERADMIN  | Desvincular cliente. |

## Zonas

| Método | Ruta                       | Rol                        | Descripción |
|--------|----------------------------|----------------------------|-------------|
| GET    | `/api/zonas`               | CLIENTE, GESTOR, SUPERADMIN| Zonas de la entidad (SUPERADMIN usa `?entidad_id=`). |
| POST   | `/api/zonas`               | GESTOR, SUPERADMIN         | Crear zona. |
| PATCH  | `/api/zonas/:id`           | GESTOR, SUPERADMIN         | Actualizar zona. |
| POST   | `/api/zonas/:id/desactivar`| GESTOR, SUPERADMIN         | Desactivar. |
| POST   | `/api/zonas/:id/activar`   | GESTOR, SUPERADMIN         | Activar. |

## Usuarios

| Método | Ruta          | Rol        | Descripción |
|--------|---------------|------------|-------------|
| GET    | `/api/usuarios` | SUPERADMIN | Listado de usuarios (para asignar gestores). |

## Pérdidas

| Método | Ruta                    | Rol    | Descripción |
|--------|-------------------------|--------|-------------|
| POST   | `/api/perdidas`         | CLIENTE| Crear (requiere cabecera `X-Entidad-Id`). |
| GET    | `/api/perdidas`         | CLIENTE| Listar las propias. |
| GET    | `/api/perdidas/:id`     | CLIENTE| Detalle propio. |
| PATCH  | `/api/perdidas/:id`     | CLIENTE| Editar (solo abiertas). |
| POST   | `/api/perdidas/:id/cerrar` | CLIENTE | Cerrar. |

## Hallazgos

| Método | Ruta                     | Rol                     | Descripción |
|--------|--------------------------|-------------------------|-------------|
| POST   | `/api/hallazgos`         | GESTOR                  | Registrar (con `nota_privada`). |
| GET    | `/api/hallazgos`         | CLIENTE                 | Públicos de la entidad (sin `nota_privada`). |
| GET    | `/api/hallazgos/:id`     | CLIENTE                 | Público individual. |
| GET    | `/api/hallazgos/admin`   | GESTOR, SUPERADMIN      | Con `nota_privada`. |
| GET    | `/api/hallazgos/admin/:id` | GESTOR, SUPERADMIN    | Detalle admin. |

## Coincidencias

| Método | Ruta                                   | Rol                     | Descripción |
|--------|----------------------------------------|-------------------------|-------------|
| GET    | `/api/coincidencias/perdidas/:perdidaId`| CLIENTE                 | Coincidencias para una pérdida propia. |
| GET    | `/api/coincidencias/hallazgos/:hallazgoId` | GESTOR, SUPERADMIN  | Posibles dueños de un hallazgo. |

## Reclamaciones

| Método | Ruta                            | Rol                     | Descripción |
|--------|---------------------------------|-------------------------|-------------|
| POST   | `/api/reclamaciones`            | CLIENTE                 | Crear (cabecera `X-Entidad-Id`). |
| GET    | `/api/reclamaciones/mis`        | CLIENTE                 | Las propias. |
| GET    | `/api/reclamaciones`            | GESTOR, SUPERADMIN      | Listado (scoped a la entidad del gestor). |
| GET    | `/api/reclamaciones/:id`        | GESTOR, SUPERADMIN      | Detalle (incluye `nota_privada` del hallazgo). |
| POST   | `/api/reclamaciones/:id/aprobar`| GESTOR, SUPERADMIN      | Aprobar (transacción con `FOR UPDATE`). |
| POST   | `/api/reclamaciones/:id/rechazar`| GESTOR, SUPERADMIN     | Rechazar. |
| POST   | `/api/reclamaciones/:id/entregar`| GESTOR, SUPERADMIN     | Confirmar entrega física. |

## Reglas transversales

- **Aislamiento multi-tenant:** todo acceso de `GESTOR` o `CLIENTE` se limita a su `entidad_id` (el GESTOR la lleva en el JWT; el CLIENTE en la cabecera `X-Entidad-Id`). `SUPERADMIN` tiene acceso global.
- **Membresía de cliente (N:M):** un `CLIENTE` solo puede operar en las entidades a las que está vinculado (`usuarios_entidades`); cualquier `X-Entidad-Id` ajena devuelve `403 Forbidden`.
- **Privacidad:** `nota_privada` nunca viaja en respuestas dirigidas a `CLIENTE`.
- **Concurrencia:** la aprobación bloquea la fila del hallazgo (`SELECT ... FOR UPDATE`) para garantizar una única reclamación aprobada.
