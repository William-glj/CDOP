import { pool } from '../db/pool.js';
import type { DbClient } from '../db/pool.js';
import type { EstadoPerdida, PerdidaEntity } from '../types/entities.js';

export interface CrearPerdidaInput {
  entidadId: string;
  zonaId: string | null;
  usuarioId: string;
  categoria: string;
  descripcion: string;
  fechaEstimada: string | null;
  /** Foto opcional (data URL o ruta de ejemplo). Sin valor = sin foto. */
  imagen?: string | null;
}

export interface ActualizarPerdidaInput {
  categoria: string;
  descripcion: string;
  fechaEstimada: string | null;
  zonaId: string | null;
  /** Foto opcional (data URL o ruta de ejemplo). Sin valor = sin foto. */
  imagen?: string | null;
}

const COLUMNAS =
  'id, entidad_id, zona_id, usuario_id, categoria, descripcion, fecha_estimada, imagen, estado, creado_en';

export async function crear(input: CrearPerdidaInput): Promise<PerdidaEntity> {
  const { rows } = await pool.query<PerdidaEntity>(
    `INSERT INTO perdidas (entidad_id, zona_id, usuario_id, categoria, descripcion, fecha_estimada, imagen)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COLUMNAS}`,
    [
      input.entidadId,
      input.zonaId,
      input.usuarioId,
      input.categoria,
      input.descripcion,
      input.fechaEstimada,
      input.imagen ?? null,
    ],
  );
  return rows[0];
}

export async function findById(
  id: string,
  db: DbClient = pool,
): Promise<PerdidaEntity | null> {
  const { rows } = await db.query<PerdidaEntity>(
    `SELECT ${COLUMNAS} FROM perdidas WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listarPorUsuario(usuarioId: string): Promise<PerdidaEntity[]> {
  const { rows } = await pool.query<PerdidaEntity>(
    `SELECT ${COLUMNAS} FROM perdidas WHERE usuario_id = $1 ORDER BY creado_en DESC`,
    [usuarioId],
  );
  return rows;
}

export async function listarPorEntidad(entidadId: string): Promise<PerdidaEntity[]> {
  const { rows } = await pool.query<PerdidaEntity>(
    `SELECT ${COLUMNAS} FROM perdidas WHERE entidad_id = $1 ORDER BY creado_en DESC`,
    [entidadId],
  );
  return rows;
}

export async function listarTodas(): Promise<PerdidaEntity[]> {
  const { rows } = await pool.query<PerdidaEntity>(
    `SELECT ${COLUMNAS} FROM perdidas ORDER BY creado_en DESC`,
  );
  return rows;
}

export async function actualizar(
  id: string,
  input: ActualizarPerdidaInput,
): Promise<PerdidaEntity | null> {
  const { rows } = await pool.query<PerdidaEntity>(
    `UPDATE perdidas
        SET categoria = $2, descripcion = $3, fecha_estimada = $4, zona_id = $5, imagen = $6
      WHERE id = $1
      RETURNING ${COLUMNAS}`,
    [id, input.categoria, input.descripcion, input.fechaEstimada, input.zonaId, input.imagen ?? null],
  );
  return rows[0] ?? null;
}

export async function actualizarEstado(
  id: string,
  estado: EstadoPerdida,
  db: DbClient = pool,
): Promise<PerdidaEntity | null> {
  const { rows } = await db.query<PerdidaEntity>(
    `UPDATE perdidas SET estado = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, estado],
  );
  return rows[0] ?? null;
}

/**
 * Elimina una pérdida. La base de datos se encarga de las vinculaciones:
 * las reclamaciones que la referencian quedan con `perdida_id = NULL`
 * (ON DELETE SET NULL), sin dejar registros huérfanos.
 */
export async function eliminar(id: string, db: DbClient = pool): Promise<boolean> {
  const { rowCount } = await db.query('DELETE FROM perdidas WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
