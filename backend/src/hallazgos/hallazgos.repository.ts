import { pool } from '../db/pool.js';
import type { DbClient } from '../db/pool.js';
import type { EstadoHallazgo, HallazgoEntity } from '../types/entities.js';

export interface CrearHallazgoInput {
  entidadId: string;
  zonaId: string;
  gestorId: string;
  categoria: string;
  descripcionPublica: string;
  notaPrivada: string;
  fechaEncuentro: string;
  /** Foto opcional (data URL o ruta de ejemplo). Sin valor = sin foto. */
  imagen?: string | null;
}

const COLUMNAS =
  'id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen, estado, creado_en';

export async function crear(input: CrearHallazgoInput): Promise<HallazgoEntity> {
  const { rows } = await pool.query<HallazgoEntity>(
    `INSERT INTO hallazgos (entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${COLUMNAS}`,
    [
      input.entidadId,
      input.zonaId,
      input.gestorId,
      input.categoria,
      input.descripcionPublica,
      input.notaPrivada,
      input.fechaEncuentro,
      input.imagen ?? null,
    ],
  );
  return rows[0];
}

export async function findById(
  id: string,
  db: DbClient = pool,
): Promise<HallazgoEntity | null> {
  const { rows } = await db.query<HallazgoEntity>(
    `SELECT ${COLUMNAS} FROM hallazgos WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

/** Bloquea la fila del hallazgo (SELECT ... FOR UPDATE) dentro de una transacción. */
export async function findByIdForUpdate(
  client: DbClient,
  id: string,
): Promise<HallazgoEntity | null> {
  const { rows } = await client.query<HallazgoEntity>(
    `SELECT ${COLUMNAS} FROM hallazgos WHERE id = $1 FOR UPDATE`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listar(): Promise<HallazgoEntity[]> {
  const { rows } = await pool.query<HallazgoEntity>(
    `SELECT ${COLUMNAS} FROM hallazgos ORDER BY creado_en DESC`,
  );
  return rows;
}

/** Varios hallazgos por id en una sola consulta (los que no existan se omiten). */
export async function listarPorIds(ids: string[]): Promise<HallazgoEntity[]> {
  if (ids.length === 0) return [];
  const { rows } = await pool.query<HallazgoEntity>(
    `SELECT ${COLUMNAS} FROM hallazgos WHERE id = ANY($1::uuid[])`,
    [ids],
  );
  return rows;
}

export async function listarPorEntidad(entidadId: string): Promise<HallazgoEntity[]> {
  const { rows } = await pool.query<HallazgoEntity>(
    `SELECT ${COLUMNAS} FROM hallazgos WHERE entidad_id = $1 ORDER BY creado_en DESC`,
    [entidadId],
  );
  return rows;
}

export async function actualizarEstado(
  id: string,
  estado: EstadoHallazgo,
  db: DbClient = pool,
): Promise<HallazgoEntity | null> {
  const { rows } = await db.query<HallazgoEntity>(
    `UPDATE hallazgos SET estado = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, estado],
  );
  return rows[0] ?? null;
}

/**
 * Elimina un hallazgo. Sus reclamaciones asociadas se eliminan en cascada
 * (ON DELETE CASCADE), evitando registros huérfanos.
 */
export async function eliminar(id: string, db: DbClient = pool): Promise<boolean> {
  const { rowCount } = await db.query('DELETE FROM hallazgos WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
