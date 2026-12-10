import { pool } from '../db/pool.js';
import type { DbClient } from '../db/pool.js';
import type { EstadoReclamacion, ReclamacionEntity } from '../types/entities.js';

export interface CrearReclamacionInput {
  entidadId: string;
  perdidaId: string | null;
  hallazgoId: string;
  usuarioId: string;
  respuestaVerificacion: string;
}

const COLUMNAS =
  'id, entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion, estado, fecha_aprobacion, fecha_entrega, creado_en';

export async function crear(
  input: CrearReclamacionInput,
): Promise<ReclamacionEntity> {
  const { rows } = await pool.query<ReclamacionEntity>(
    `INSERT INTO reclamaciones (entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNAS}`,
    [
      input.entidadId,
      input.perdidaId,
      input.hallazgoId,
      input.usuarioId,
      input.respuestaVerificacion,
    ],
  );
  return rows[0];
}

export async function findById(
  id: string,
  db: DbClient = pool,
): Promise<ReclamacionEntity | null> {
  const { rows } = await db.query<ReclamacionEntity>(
    `SELECT ${COLUMNAS} FROM reclamaciones WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

/** Bloquea la fila de la reclamación dentro de una transacción. */
export async function findByIdForUpdate(
  client: DbClient,
  id: string,
): Promise<ReclamacionEntity | null> {
  const { rows } = await client.query<ReclamacionEntity>(
    `SELECT ${COLUMNAS} FROM reclamaciones WHERE id = $1 FOR UPDATE`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listarPorUsuario(usuarioId: string): Promise<ReclamacionEntity[]> {
  const { rows } = await pool.query<ReclamacionEntity>(
    `SELECT ${COLUMNAS} FROM reclamaciones WHERE usuario_id = $1 ORDER BY creado_en DESC`,
    [usuarioId],
  );
  return rows;
}

export async function listarPorHallazgo(hallazgoId: string): Promise<ReclamacionEntity[]> {
  const { rows } = await pool.query<ReclamacionEntity>(
    `SELECT ${COLUMNAS} FROM reclamaciones WHERE hallazgo_id = $1 ORDER BY creado_en ASC`,
    [hallazgoId],
  );
  return rows;
}

export async function listarPorEntidad(entidadId: string): Promise<ReclamacionEntity[]> {
  const { rows } = await pool.query<ReclamacionEntity>(
    `SELECT ${COLUMNAS} FROM reclamaciones WHERE entidad_id = $1 ORDER BY creado_en DESC`,
    [entidadId],
  );
  return rows;
}

export async function listarTodas(): Promise<ReclamacionEntity[]> {
  const { rows } = await pool.query<ReclamacionEntity>(
    `SELECT ${COLUMNAS} FROM reclamaciones ORDER BY creado_en DESC`,
  );
  return rows;
}

export async function existe(
  usuarioId: string,
  hallazgoId: string,
): Promise<boolean> {
  const { rows } = await pool.query<{ existe: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM reclamaciones
       WHERE usuario_id = $1 AND hallazgo_id = $2
     ) AS existe`,
    [usuarioId, hallazgoId],
  );
  return rows[0].existe;
}

export async function marcarAprobada(
  id: string,
  client: DbClient,
): Promise<ReclamacionEntity | null> {
  const { rows } = await client.query<ReclamacionEntity>(
    `UPDATE reclamaciones SET estado = 'APROBADA', fecha_aprobacion = now()
      WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id],
  );
  return rows[0] ?? null;
}

/** Rechaza el resto de reclamaciones pendientes del mismo hallazgo. */
export async function rechazarPendientesDeHallazgo(
  hallazgoId: string,
  exceptoId: string,
  client: DbClient,
): Promise<ReclamacionEntity[]> {
  const { rows } = await client.query<ReclamacionEntity>(
    `UPDATE reclamaciones SET estado = 'RECHAZADA'
      WHERE hallazgo_id = $1 AND id <> $2 AND estado = 'PENDIENTE'
      RETURNING ${COLUMNAS}`,
    [hallazgoId, exceptoId],
  );
  return rows;
}

export async function marcarRechazada(
  id: string,
  db: DbClient = pool,
): Promise<ReclamacionEntity | null> {
  const { rows } = await db.query<ReclamacionEntity>(
    `UPDATE reclamaciones SET estado = 'RECHAZADA' WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id],
  );
  return rows[0] ?? null;
}

/** SUPERADMIN: fija el estado de una reclamación (corrección manual). */
export async function actualizarEstado(
  id: string,
  estado: EstadoReclamacion,
): Promise<ReclamacionEntity | null> {
  const { rows } = await pool.query<ReclamacionEntity>(
    `UPDATE reclamaciones SET estado = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, estado],
  );
  return rows[0] ?? null;
}

export async function confirmarEntrega(
  id: string,
  client: DbClient,
): Promise<ReclamacionEntity | null> {
  const { rows } = await client.query<ReclamacionEntity>(
    `UPDATE reclamaciones SET fecha_entrega = now() WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id],
  );
  return rows[0] ?? null;
}

/** Elimina una reclamación (registro hoja, sin dependientes). */
export async function eliminar(id: string, db: DbClient = pool): Promise<boolean> {
  const { rowCount } = await db.query('DELETE FROM reclamaciones WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
