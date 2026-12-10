import { pool } from '../db/pool.js';
import type { EntidadEntity } from '../types/entities.js';

export interface CrearEntidadInput {
  nombre: string;
  tipo: string;
  slug: string;
}

export interface ActualizarEntidadInput {
  nombre?: string;
  tipo?: string;
  slug?: string;
}

const COLUMNAS = 'id, nombre, tipo, slug, activa, creado_en';

export async function crear(input: CrearEntidadInput): Promise<EntidadEntity> {
  const { rows } = await pool.query<EntidadEntity>(
    `INSERT INTO entidades (nombre, tipo, slug)
     VALUES ($1, $2, $3)
     RETURNING ${COLUMNAS}`,
    [input.nombre, input.tipo, input.slug],
  );
  return rows[0];
}

export async function findById(id: string): Promise<EntidadEntity | null> {
  const { rows } = await pool.query<EntidadEntity>(
    `SELECT ${COLUMNAS} FROM entidades WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findBySlug(slug: string): Promise<EntidadEntity | null> {
  const { rows } = await pool.query<EntidadEntity>(
    `SELECT ${COLUMNAS} FROM entidades WHERE slug = $1`,
    [slug],
  );
  return rows[0] ?? null;
}

export async function listar(): Promise<EntidadEntity[]> {
  const { rows } = await pool.query<EntidadEntity>(
    `SELECT ${COLUMNAS} FROM entidades ORDER BY creado_en ASC`,
  );
  return rows;
}

export async function listarActivas(): Promise<EntidadEntity[]> {
  const { rows } = await pool.query<EntidadEntity>(
    `SELECT ${COLUMNAS} FROM entidades WHERE activa = TRUE ORDER BY nombre ASC`,
  );
  return rows;
}

export async function actualizar(
  id: string,
  input: ActualizarEntidadInput,
): Promise<EntidadEntity | null> {
  const { rows } = await pool.query<EntidadEntity>(
    `UPDATE entidades
        SET nombre = COALESCE($2, nombre),
            tipo   = COALESCE($3, tipo),
            slug   = COALESCE($4, slug)
      WHERE id = $1
      RETURNING ${COLUMNAS}`,
    [id, input.nombre ?? null, input.tipo ?? null, input.slug ?? null],
  );
  return rows[0] ?? null;
}

export async function actualizarActiva(
  id: string,
  activa: boolean,
): Promise<EntidadEntity | null> {
  const { rows } = await pool.query<EntidadEntity>(
    `UPDATE entidades SET activa = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, activa],
  );
  return rows[0] ?? null;
}

/** Nombres de varias entidades (id → nombre) en una sola consulta. */
export async function nombresPorIds(ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { rows } = await pool.query<{ id: string; nombre: string }>(
    'SELECT id, nombre FROM entidades WHERE id = ANY($1::uuid[])',
    [ids],
  );
  return new Map(rows.map((fila) => [fila.id, fila.nombre]));
}
