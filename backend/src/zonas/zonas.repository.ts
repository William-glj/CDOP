import { pool } from '../db/pool.js';
import type { ZonaEntity } from '../types/entities.js';

export interface CrearZonaInput {
  entidadId: string;
  nombre: string;
  descripcion: string | null;
}

export interface ActualizarZonaInput {
  nombre?: string;
  descripcion?: string;
}

const COLUMNAS = 'id, entidad_id, nombre, descripcion, activa, creado_en';

export async function crear(input: CrearZonaInput): Promise<ZonaEntity> {
  const { rows } = await pool.query<ZonaEntity>(
    `INSERT INTO zonas (entidad_id, nombre, descripcion)
     VALUES ($1, $2, $3)
     RETURNING ${COLUMNAS}`,
    [input.entidadId, input.nombre, input.descripcion],
  );
  return rows[0];
}

export async function findById(id: string): Promise<ZonaEntity | null> {
  const { rows } = await pool.query<ZonaEntity>(
    `SELECT ${COLUMNAS} FROM zonas WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listarPorEntidad(entidadId: string): Promise<ZonaEntity[]> {
  const { rows } = await pool.query<ZonaEntity>(
    `SELECT ${COLUMNAS} FROM zonas WHERE entidad_id = $1 ORDER BY nombre ASC`,
    [entidadId],
  );
  return rows;
}

export async function listarActivasPorEntidad(entidadId: string): Promise<ZonaEntity[]> {
  const { rows } = await pool.query<ZonaEntity>(
    `SELECT ${COLUMNAS} FROM zonas WHERE entidad_id = $1 AND activa = TRUE ORDER BY nombre ASC`,
    [entidadId],
  );
  return rows;
}

export async function actualizar(
  id: string,
  input: ActualizarZonaInput,
): Promise<ZonaEntity | null> {
  const { rows } = await pool.query<ZonaEntity>(
    `UPDATE zonas
        SET nombre      = COALESCE($2, nombre),
            descripcion = COALESCE($3, descripcion)
      WHERE id = $1
      RETURNING ${COLUMNAS}`,
    [id, input.nombre ?? null, input.descripcion ?? null],
  );
  return rows[0] ?? null;
}

export async function actualizarActiva(
  id: string,
  activa: boolean,
): Promise<ZonaEntity | null> {
  const { rows } = await pool.query<ZonaEntity>(
    `UPDATE zonas SET activa = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, activa],
  );
  return rows[0] ?? null;
}
