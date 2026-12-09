# Deep-dive: Aprobación concurrente de reclamaciones con `SELECT … FOR UPDATE`

> Funcionalidad elegida para el *deep-dive individual* (~5 min).
> Localización: `backend/src/reclamaciones/reclamaciones.service.ts` +
> `backend/src/reclamaciones/reclamaciones.repository.ts` + `backend/src/db/pool.ts`.

---

## 1. Qué hace (en una frase)

Garantiza que **un objeto encontrado (`hallazgo`) solo pueda tener una reclamación aprobada**, incluso
cuando **dos gestores aprueban a la vez**, dentro de una transacción que bloquea la fila a nivel de
base de datos.

---

## 2. Por qué es un problema difícil (la concurrencia)

Sin control de concurrencia, dos gestores podrían pulsar "Aprobar" al mismo tiempo sobre dos
reclamaciones distintas del **mismo** hallazgo:

1. El gestor A lee el hallazgo → estado `EN_CUSTODIA` → decide aprobar.
2. El gestor B lee el hallazgo → estado `EN_CUSTODIA` → decide aprobar.
3. Ambos lo marcan como aprobado → **dos dueños para un mismo objeto**.

Este es el clásico *lost update* / *race condition*. La solución es serializar las aprobaciones
bloqueando la fila del hallazgo mientras dura la decisión.

---

## 3. Recorrido por el código

### 3.1. La transacción (`withTransaction`)

El servicio envuelve toda la operación en una transacción. `withTransaction` (en `db/pool.ts`) abre un
`BEGIN`, ejecuta la función y hace `COMMIT` o `ROLLBACK` automáticamente si algo falla:

```ts
// db/pool.ts
export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await fn(client);
    await client.query('COMMIT');
    return resultado;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
```

### 3.2. El orden de bloqueo (anti-deadlock)

```ts
// reclamaciones.service.ts — aprobarReclamacion
return withTransaction(async (client) => {
  // 1) Leer la reclamación y verificar tenant
  const reclamacionInicial = await reclamacionesRepo.findById(reclamacionId, client);
  verificarTenant(reclamacionInicial, entidadId);

  // 2) BLOQUEAR EL HALLAZGO PRIMERO (serializa aprobaciones concurrentes)
  const hallazgo = await hallazgosRepo.findByIdForUpdate(client, reclamacionInicial.hallazgo_id);
  if (hallazgo.estado !== 'EN_CUSTODIA') {
    throw new ConflictError('El hallazgo ya fue asignado a otra reclamación');
  }

  // 3) Bloquear la reclamación y validar su estado
  const reclamacion = await reclamacionesRepo.findByIdForUpdate(client, reclamacionId);
  if (reclamacion.estado !== 'PENDIENTE') {
    throw new ConflictError('Solo se pueden aprobar reclamaciones pendientes');
  }

  // 4) Aplicar cambios
  await hallazgosRepo.actualizarEstado(hallazgo.id, 'RESERVADO', client);
  const aprobada = await reclamacionesRepo.marcarAprobada(reclamacion.id, client);
  await reclamacionesRepo.rechazarPendientesDeHallazgo(hallazgo.id, reclamacion.id, client);
  return aprobada;
});
```

### 3.3. El bloqueo de fila en el repositorio

```ts
// reclamaciones.repository.ts
export async function findByIdForUpdate(client, id) {
  const { rows } = await client.query(
    `SELECT ${COLUMNAS} FROM reclamaciones WHERE id = $1 FOR UPDATE`, [id]);
  return rows[0] ?? null;
}
```

Y el bloqueo del hallazgo (en `hallazgos.repository.ts`) es análogo:

```sql
SELECT ... FROM hallazgos WHERE id = $1 FOR UPDATE
```

`FOR UPDATE` **bloquea la fila** hasta el final de la transacción. Si otra transacción intenta
bloquear la misma fila, **espera** a que la primera haga `COMMIT`/`ROLLBACK`.

### 3.4. El rechazo automático del resto

```ts
// reclamaciones.repository.ts — rechazarPendientesDeHallazgo
UPDATE reclamaciones SET estado = 'RECHAZADA'
  WHERE hallazgo_id = $1 AND id <> $2 AND estado = 'PENDIENTE'
```

Al aprobar una reclamación, **todas las demás pendientes del mismo hallazgo** se rechazan de golpe,
dejando el sistema consistente (un solo dueño).

---

## 4. Por qué se bloquea en este orden (hallazgo → reclamación → pérdida)

El orden de adquisición de locks es **consistente** en las tres operaciones transaccionales
(`aprobar`, `rechazar`, `confirmar entrega`): siempre `hallazgo → reclamación → pérdida`. Esto evita
**deadlocks** (dos transacciones esperándose mutuamente por locks tomados en orden inverso).

---

## 5. Reglas de negocio protegidas

| Regla | Dónde se garantiza |
|---|---|
| Solo `EN_CUSTODIA` puede aprobarse | `hallazgo.estado !== 'EN_CUSTODIA'` → `409` |
| Solo reclamaciones `PENDIENTE` se aprueban/rechazan | `reclamacion.estado !== 'PENDIENTE'` → `409` |
| Aislamiento multi-tenant | `verificarTenant(...)` → `403` si la reclamación no es de tu entidad |
| La entrega exige aprobación previa | `reclamacion.estado !== 'APROBADA'` → `400` |
| No se puede entregar dos veces | `fecha_entrega !== null` → `409` |
| Un cliente no duplica reclamación | índice único `(usuario_id, hallazgo_id)` |

---

## 6. Casos límite que resuelve

- **Dos aprobaciones simultáneas del mismo hallazgo**: la segunda se bloquea en `FOR UPDATE`, y al
  reanudar ve `estado != EN_CUSTODIA` → `409 Conflict`.
- **Aprobar algo ya reservado/entregado** → `409`.
- **Entregar sin aprobar** → `400`.
- **Fallo a mitad de la operación** → `ROLLBACK` deja la BD intacta.

---

## 7. Cómo se prueba

- **Test de concurrencia real** (`backend/tests/integration/concurrencia-aprobacion.integration.test.ts`):
  lanza dos peticiones simultáneas (`Promise.all`) para aprobar dos reclamaciones del mismo hallazgo y
  verifica que **exactamente una** devuelve `200` y la otra `409`, quedando el resto `RECHAZADA`.
- **Tests de servicio** (unit, mocks de repositorio): cubren estados inválidos y verificación de tenant.

---

## 8. Guion de 5 minutos (talking points)

1. **El problema**: dos gestores aprueban a la vez → dos dueños. (30 s)
2. **La solución**: transacción + `SELECT … FOR UPDATE` sobre el hallazgo. (1 min)
3. **El orden de bloqueo** hallazgo→reclamación→pérdida para evitar deadlocks. (1 min)
4. **Efecto en cascada**: aprobar rechaza automáticamente el resto. (45 s)
5. **Prueba de fuego**: test de integración con `Promise.all`. (45 s)

---

## 9. Otras funcionalidades candidatas (para repartir entre el equipo)

- **Motor de coincidencias bidireccional** (`coincidencias/coincidencias.service.ts`): algoritmo propio
  de puntuación por categoría + zona + fecha + palabras, en ambas direcciones.
- **Aislamiento multi-tenant** (`auth/auth.middleware.ts` → `requireTenantAccess()`): resolución de la
  entidad por JWT (GESTOR) o cabecera `X-Entidad-Id` + membresía (CLIENTE), con `403` cross-entidad.
- **Privacidad del DTO** (`dto/hallazgo.dto.ts` → `aHallazgoPublico`): `Omit<HallazgoEntity,'nota_privada'>`
  para que el campo confidencial jamás viaje al cliente.
