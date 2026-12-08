import { pool } from '../db/pool.js';
import type { DbClient } from '../db/pool.js';
import type { EstadoHallazgo, HallazgoEntity } from '../types/entities.js';

export interface CrearHallazgoInput {
  conserjeId: string;
  categoria: string;
  descripcionPublica: string;
  notaPrivada: string;
  zonaEncuentro: string;
  fechaEncuentro: string;
  /** Foto opcional (data URL o ruta de ejemplo). Sin valor = sin foto. */
  imagen?: string | null;
}

const COLUMNAS =
  'id, conserje_id, categoria, descripcion_publica, nota_privada, zona_encuentro, fecha_encuentro, imagen, estado, creado_en';

export async function crear(input: CrearHallazgoInput): Promise<HallazgoEntity> {
  const { rows } = await pool.query<HallazgoEntity>(
    `INSERT INTO hallazgos (conserje_id, categoria, descripcion_publica, nota_privada, zona_encuentro, fecha_encuentro, imagen)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${COLUMNAS}`,
    [
      input.conserjeId,
      input.categoria,
      input.descripcionPublica,
      input.notaPrivada,
      input.zonaEncuentro,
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
