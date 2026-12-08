import { pool } from '../db/pool.js';
import type { DbClient } from '../db/pool.js';
import type { EstadoPerdida, PerdidaEntity } from '../types/entities.js';

export interface CrearPerdidaInput {
  alumnoId: string;
  categoria: string;
  descripcion: string;
  fechaEstimada: string | null;
  zonasPosibles: string[];
  /** Foto opcional (data URL o ruta de ejemplo). Sin valor = sin foto. */
  imagen?: string | null;
}

export interface ActualizarPerdidaInput {
  categoria: string;
  descripcion: string;
  fechaEstimada: string | null;
  zonasPosibles: string[];
  /** Foto opcional (data URL o ruta de ejemplo). Sin valor = sin foto. */
  imagen?: string | null;
}

const COLUMNAS =
  'id, alumno_id, categoria, descripcion, fecha_estimada, zonas_posibles, imagen, estado, creado_en';

export async function crear(input: CrearPerdidaInput): Promise<PerdidaEntity> {
  const { rows } = await pool.query<PerdidaEntity>(
    `INSERT INTO perdidas (alumno_id, categoria, descripcion, fecha_estimada, zonas_posibles, imagen)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNAS}`,
    [input.alumnoId, input.categoria, input.descripcion, input.fechaEstimada, input.zonasPosibles, input.imagen ?? null],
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

export async function listarPorAlumno(alumnoId: string): Promise<PerdidaEntity[]> {
  const { rows } = await pool.query<PerdidaEntity>(
    `SELECT ${COLUMNAS} FROM perdidas WHERE alumno_id = $1 ORDER BY creado_en DESC`,
    [alumnoId],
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
        SET categoria = $2, descripcion = $3, fecha_estimada = $4, zonas_posibles = $5, imagen = $6
      WHERE id = $1
      RETURNING ${COLUMNAS}`,
    [id, input.categoria, input.descripcion, input.fechaEstimada, input.zonasPosibles, input.imagen ?? null],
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
