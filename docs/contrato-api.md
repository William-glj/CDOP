# Contrato de la API

> Plataforma multi-entidad de objetos perdidos. Las rutas de negocio comienzan por `/api`. La comprobación de salud se publica en `/health`.

## Cabeceras y respuestas comunes

- **Autenticación.** Envía `Authorization: Bearer <jwt>` en todas las rutas cuyo rol sea CLIENTE, GESTOR o SUPERADMIN. El JWT identifica al usuario mediante `sub`, `email`, `rol` y `entidadId`. Este último contiene la entidad asignada al GESTOR y vale `null` para CLIENTE y SUPERADMIN.
- **Entidad activa del CLIENTE.** Envía también `X-Entidad-Id: <uuid>` en las cinco operaciones marcadas con **X-Entidad-Id**. En ellas, el middleware `requireTenantAccess` comprueba la membresía. Un cliente puede estar vinculado a varias entidades. Las rutas de historial y detalle propios identifican al propietario por el JWT. El selector y la unión por código solo requieren el JWT.
- **Alcance del GESTOR y del SUPERADMIN.** El GESTOR opera en la entidad de su JWT. El SUPERADMIN tiene alcance global dentro de las rutas que admiten su rol. Una entidad suspendida devuelve `403` al CLIENTE o GESTOR que intente operar sobre ella.
- **Formato.** Para enviar un cuerpo usa `Content-Type: application/json`. El límite del cuerpo completo es de 2 MB. Helmet añade cabeceras de seguridad a las respuestas. Los listados devuelven un array JSON, incluso cuando está vacío (`[]`). Las respuestas `204` carecen de cuerpo.
- **Parámetros.** Los identificadores de ruta, como `:id`, `:usuarioId`, `:perdidaId` y `:hallazgoId`, son UUID. Los campos indicados como opcionales se pueden omitir. Se indica expresamente cuándo admiten `null`.

Los errores devuelven `{ "error": "mensaje" }`. Cuando el cliente necesita distinguir el motivo se añade `codigo`: una entidad suspendida responde `403` con `{ "error": "…", "codigo": "ENTIDAD_SUSPENDIDA" }`, y el frontend lo usa para mostrar el aviso de suspensión (y, si es un CLIENTE, olvidar esa entidad activa). Si falla un esquema Zod, el `400` incluye además `detalle`, un array de objetos `{ campo, mensaje }` que identifica los campos afectados.

| Código | Cuándo se devuelve |
|--------|--------------------|
| 400 | JSON mal formado, datos inválidos, UUID mal formado en la ruta o en `X-Entidad-Id`, o ausencia de una cabecera de entidad obligatoria. |
| 401 | Falta el JWT, es inválido o ha caducado. En el login también indica credenciales inválidas. |
| 403 | Rol sin permiso, acceso fuera de la entidad o de la propiedad permitida, falta de membresía o entidad suspendida para CLIENTE y GESTOR. |
| 404 | Ruta desconocida o recurso solicitado inexistente. |
| 409 | Conflicto de estado o violación de una restricción única, por ejemplo un slug duplicado o dos zonas con el mismo nombre en la misma entidad. |
| 413 | El cuerpo JSON supera 2 MB. |
| 429 | Se ha alcanzado el límite de intentos fallidos en el login con contraseña. |
| 500 | Error interno inesperado. |

## Salud

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| GET | `/health` | Público | `200` con `{ "estado": "ok" }` si el proceso HTTP responde. |

## Autenticación

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| POST | `/api/auth/registro` | Público | `201` con la sesión del nuevo CLIENTE. Email ya registrado → `409`. |
| POST | `/api/auth/login` | Público | `200` con la sesión. Credenciales incorrectas → `401`. Tras 10 intentos fallidos en 15 minutos para la misma combinación de IP y email, las siguientes solicitudes reciben `429`. Los aciertos no cuentan. |
| POST | `/api/auth/google` | Público | `200` con la sesión. Verifica el token de Google, recupera o vincula la cuenta existente, o crea un CLIENTE. Token inválido o caducado → `401`. |

**Cuerpos y respuesta**

- Registro requiere `nombre` (texto recortado, 1–200 caracteres), `email` (dirección válida) y `password` (8–200 caracteres). El servidor asigna el rol CLIENTE.
- Login requiere `email` válido y `password` de al menos un carácter. Google requiere `idToken` de tipo texto y al menos un carácter.
- Las tres operaciones devuelven `{ token, usuario }`. El usuario público contiene `id`, `nombre`, `email`, `rol`, `entidad_id` y `creado_en`.

## Entidades

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| GET | `/api/entidades/activas` | CLIENTE | `200` con las entidades públicas activas a las que está vinculado el cliente. |
| POST | `/api/entidades/unirse` | CLIENTE | `200` con la entidad pública asociada al código. Repetir la petición devuelve la misma entidad sin duplicar la membresía. Código sin entidad → `404`. Entidad suspendida → `403`. |
| GET | `/api/entidades/mi` | GESTOR | `200` con la entidad completa asignada al gestor. |
| GET | `/api/entidades/mi/invitacion` | GESTOR | `200` con `{ codigo }` de su entidad. |
| GET | `/api/entidades` | SUPERADMIN | `200` con todas las entidades, incluidas las suspendidas. |
| POST | `/api/entidades` | SUPERADMIN | `201` con la entidad creada. Slug ocupado → `409`. |
| GET | `/api/entidades/:id` | SUPERADMIN, GESTOR | `200` con la entidad completa. El gestor solo puede consultar la suya. |
| PATCH | `/api/entidades/:id` | SUPERADMIN, GESTOR | `200` con la entidad actualizada. El gestor solo puede editar la suya. Slug ocupado → `409`. |
| GET | `/api/entidades/:id/invitacion` | SUPERADMIN | `200` con `{ codigo }` de la entidad indicada. |
| POST | `/api/entidades/:id/suspender` | SUPERADMIN | `200` con la entidad y `activa: false`. |
| POST | `/api/entidades/:id/reactivar` | SUPERADMIN | `200` con la entidad y `activa: true`. |
| GET | `/api/entidades/:id/gestores` | SUPERADMIN | `200` con los gestores asignados a la entidad. |
| POST | `/api/entidades/:id/gestores` | SUPERADMIN | `201` con el usuario después de asignarle el rol GESTOR y la entidad. |
| DELETE | `/api/entidades/:id/gestores/:usuarioId` | SUPERADMIN | `200` con el usuario convertido en CLIENTE y `entidad_id: null`. Si no era gestor de esa entidad → `403`. |
| GET | `/api/entidades/:id/clientes` | SUPERADMIN | `200` con los usuarios públicos de rol CLIENTE vinculados a la entidad. |
| POST | `/api/entidades/:id/clientes` | SUPERADMIN | `201` con el usuario público, incluso si ya estaba vinculado. Si el usuario tiene otro rol → `403`. |
| DELETE | `/api/entidades/:id/clientes/:usuarioId` | SUPERADMIN | `204` al retirar la membresía, también si el vínculo ya había desaparecido y ambos registros existen. |

**Cuerpos y respuestas**

- Crear una entidad requiere `nombre` (1–200 caracteres), `tipo` (1–100) y `slug` (1–100). Se recortan los tres textos. El slug admite grupos de letras ASCII minúsculas o dígitos separados por un único guion, por ejemplo `ies-norte-2`. El PATCH acepta los mismos campos, todos opcionales.
- Para unirse se envía `{ "codigo": "XXXX-XXXX" }`, donde las X representan los ocho caracteres del código. El servidor lo deriva del id y del slug mediante HMAC-SHA256 y lo expresa en base32 Crockford. Se admite en minúsculas y con o sin el guion central. La entidad pública contiene `{ id, nombre, tipo, slug }`. La entidad completa añade `activa` y `creado_en`.
- Las dos operaciones POST de asignación reciben `{ usuario_id }` con un UUID. Suspender y reactivar se invocan sin cuerpo. Las operaciones que buscan una entidad o un usuario concretos devuelven `404` si no existen.

## Zonas

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| GET | `/api/zonas` | CLIENTE, GESTOR, SUPERADMIN | `200`. CLIENTE envía **X-Entidad-Id** y recibe solo zonas activas. GESTOR recibe todas las de su entidad. SUPERADMIN debe indicar `?entidad_id=<uuid>` para ver las de esa entidad (`400` si falta). |
| POST | `/api/zonas` | GESTOR, SUPERADMIN | `201` con la zona creada. SUPERADMIN indica la entidad en el cuerpo. GESTOR crea en la de su JWT. |
| PATCH | `/api/zonas/:id` | GESTOR, SUPERADMIN | `200` con la zona actualizada. |
| POST | `/api/zonas/:id/desactivar` | GESTOR, SUPERADMIN | `200` con la zona desactivada. |
| POST | `/api/zonas/:id/activar` | GESTOR, SUPERADMIN | `200` con la zona activa. |

**Cuerpos y respuestas.** Crear requiere `nombre` (texto recortado, 1–100 caracteres). Admite `descripcion` opcional (texto recortado, hasta 300) y `entidad_id` (UUID, obligatorio para SUPERADMIN). El PATCH admite `nombre` y `descripcion` opcionales con los mismos límites. Activar y desactivar se invocan sin cuerpo. La zona contiene `id`, `entidad_id`, `nombre`, `descripcion` (puede ser `null`), `activa` y `creado_en`. Una zona ajena al GESTOR devuelve `403`; una zona inexistente en una operación por id devuelve `404`.

## Usuarios

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| GET | `/api/usuarios` | SUPERADMIN | `200` con la lista de usuarios públicos para administrar asignaciones. Los campos son los del usuario de autenticación. |

## Pérdidas

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| POST | `/api/perdidas` | CLIENTE | `201` con la pérdida en estado `ABIERTA` en la entidad elegida mediante **X-Entidad-Id**. |
| GET | `/api/perdidas` | CLIENTE | `200` con las pérdidas del usuario autenticado. |
| GET | `/api/perdidas/admin` | SUPERADMIN | `200` con las pérdidas de todas las entidades. |
| GET | `/api/perdidas/:id` | CLIENTE | `200` con una pérdida propia. |
| PATCH | `/api/perdidas/:id` | CLIENTE | `200` con la pérdida propia editada. Si su estado es distinto de `ABIERTA` → `400`. |
| POST | `/api/perdidas/:id/cerrar` | CLIENTE | `200` con la pérdida propia en estado `CERRADA`. Requiere que esté `ABIERTA` (`400` en otro estado). |
| PATCH | `/api/perdidas/:id/estado` | SUPERADMIN | `200` con el estado corregido. |
| DELETE | `/api/perdidas/:id` | SUPERADMIN | `204`. Elimina la pérdida. Sus reclamaciones se conservan con `perdida_id: null`. |

**Cuerpos y respuestas**

- Crear y editar requieren `categoria` (texto recortado, 1–100 caracteres) y `descripcion` (texto recortado no vacío). Son opcionales `fecha_estimada` (fecha ISO `AAAA-MM-DD`), `zona_id` (UUID) e `imagen`. En el PATCH, omitir la fecha o la zona borra ese dato. Omitir la imagen conserva la foto y enviar `"imagen": null` la elimina.
- El PATCH de estado requiere `{ estado }` con `ABIERTA`, `RESUELTA` o `CERRADA`. Cerrar se invoca sin cuerpo. El detalle, la edición y el cierre de una pérdida ajena devuelven `403`. Una pérdida inexistente en una operación por id devuelve `404`.

**Formato de imagen para pérdidas y hallazgos.** Se admite `null`, una data URL base64 de tipo `image/jpeg`, `image/png` o `image/webp`, o una ruta local del tipo `/ejemplos/mochila-azul.jpg`. El nombre del ejemplo admite letras ASCII minúsculas, dígitos y guiones con extensión `.jpg`, `.jpeg`, `.png` o `.webp`. El campo admite hasta 1.500.000 caracteres. Un formato no admitido (incluida una URL externa) o un campo demasiado largo devuelve `400` si el cuerpo cabe en el límite de 2 MB.

## Hallazgos

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| POST | `/api/hallazgos` | GESTOR | `201` con el hallazgo en estado `EN_CUSTODIA`, incluida la nota de verificación. |
| GET | `/api/hallazgos` | CLIENTE | `200` con los hallazgos públicos de la entidad elegida mediante **X-Entidad-Id**, en todos los estados. |
| GET | `/api/hallazgos/admin` | GESTOR, SUPERADMIN | `200` con los hallazgos completos de la entidad del gestor o de todas para SUPERADMIN. |
| GET | `/api/hallazgos/admin/:id` | GESTOR, SUPERADMIN | `200` con el hallazgo completo y su `nota_privada`. |
| GET | `/api/hallazgos/:id` | CLIENTE | `200` con el hallazgo público de la entidad elegida mediante **X-Entidad-Id**. |
| PATCH | `/api/hallazgos/:id/estado` | SUPERADMIN | `200` con el hallazgo completo y el estado corregido. |
| DELETE | `/api/hallazgos/:id` | SUPERADMIN | `204`. Elimina el hallazgo y sus reclamaciones en cascada. |

**Cuerpos y respuestas.** Crear requiere `categoria` (texto recortado, 1–100 caracteres), `descripcion_publica` y `nota_privada` (textos recortados no vacíos), `zona_id` (UUID) y `fecha_encuentro` (fecha ISO `AAAA-MM-DD`). Admite la misma `imagen` opcional que una pérdida. El PATCH recibe `{ estado }` con `EN_CUSTODIA`, `RESERVADO` o `ENTREGADO`. Los detalles devuelven `403` por hallazgo de otra entidad para CLIENTE o GESTOR y `404` si no existe. La vista pública excluye `nota_privada` en todas las respuestas al CLIENTE, incluidas las coincidencias.

## Coincidencias

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| GET | `/api/coincidencias/perdidas/:perdidaId` | CLIENTE | `200` con un array de `{ hallazgo, puntuacion }` para una pérdida propia. Busca hallazgos públicos en estado `EN_CUSTODIA` dentro de la entidad de la pérdida. |
| GET | `/api/coincidencias/hallazgos/:hallazgoId` | GESTOR, SUPERADMIN | `200` con un array de `{ perdida, puntuacion, usuarioNombre }`. Busca pérdidas `ABIERTA` de la entidad del hallazgo. |

Ambas consultas se invocan sin cuerpo. Comparan categoría, zona, fecha y palabras de la descripción. Devuelven las coincidencias con puntuación positiva en orden descendente. Una pérdida ajena al cliente o un hallazgo ajeno a la entidad del gestor devuelve `403`. Si el recurso inicial no existe, devuelven `404`.

## Reclamaciones

| Método | Ruta | Roles | Descripción |
|--------|------|-------|-------------|
| POST | `/api/reclamaciones` | CLIENTE | `201` con la reclamación `PENDIENTE` en la entidad elegida mediante **X-Entidad-Id**. |
| GET | `/api/reclamaciones/mis` | CLIENTE | `200` con las reclamaciones del usuario autenticado en todas sus entidades. Cada una incluye `hallazgo` (vista pública, sin `nota_privada`; `null` si se eliminó) y `entidad_nombre`, para mostrarlas sin depender de la entidad activa. |
| GET | `/api/reclamaciones` | GESTOR, SUPERADMIN | `200` con las reclamaciones de la entidad del gestor o de todas para SUPERADMIN. |
| GET | `/api/reclamaciones/:id` | GESTOR, SUPERADMIN | `200` con el detalle para revisar la reclamación. |
| POST | `/api/reclamaciones/:id/aprobar` | GESTOR, SUPERADMIN | `200` con la reclamación aprobada. Requiere reclamación `PENDIENTE` y hallazgo `EN_CUSTODIA` (`409` en otro estado). |
| POST | `/api/reclamaciones/:id/rechazar` | GESTOR, SUPERADMIN | `200` con la reclamación rechazada. Si ya no está `PENDIENTE` → `409`. |
| POST | `/api/reclamaciones/:id/entregar` | GESTOR, SUPERADMIN | `200` con la reclamación y su `fecha_entrega`. Si no está aprobada → `400`. Entrega ya confirmada → `409`. |
| PATCH | `/api/reclamaciones/:id/estado` | SUPERADMIN | `200` con la reclamación tras corregir directamente su estado. |
| DELETE | `/api/reclamaciones/:id` | SUPERADMIN | `204` al eliminar la reclamación. |

**Cuerpos y respuestas**

- Crear requiere `hallazgo_id` (UUID) y `respuesta_verificacion` (texto recortado no vacío). Admite `perdida_id` (UUID) de una pérdida propia de la misma entidad. Una referencia inexistente devuelve `404`. Una pérdida ajena o un recurso de otra entidad devuelve `403`. Un hallazgo fuera de custodia o una segunda reclamación del mismo usuario sobre el mismo hallazgo devuelve `409`.
- El detalle incluye `{ reclamacion, perdida, hallazgo, reclamante, puntuacionCompatibilidad }`. El hallazgo incluye `nota_privada`. El reclamante es `{ id, nombre }` o `null`. Si no hay pérdida vinculada, `perdida` es `null` y la puntuación es `0`.
- Aprobar, rechazar y entregar se invocan sin cuerpo. La aprobación bloquea la fila del hallazgo con `SELECT … FOR UPDATE` dentro de una transacción. Una sola aprobación puede prosperar para el mismo hallazgo. La operación lo deja `RESERVADO` y rechaza las demás reclamaciones pendientes. La entrega lo deja `ENTREGADO`, marca la pérdida vinculada como `RESUELTA` y mantiene la reclamación `APROBADA`.
- El PATCH administrativo recibe `{ estado }` con `PENDIENTE`, `APROBADA` o `RECHAZADA`. Solo actualiza el campo de estado de la reclamación. Los efectos sobre el hallazgo, las otras reclamaciones y las fechas corresponden a las operaciones de aprobación y entrega.
