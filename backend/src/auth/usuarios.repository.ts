import { pool } from '../db/pool.js';
import type { Rol, UsuarioEntity } from '../types/entities.js';

export interface CrearUsuarioInput {
  nombre: string;
  email: string;
  passwordHash: string | null;
  googleId: string | null;
  rol: Rol;
}

const COLUMNAS =
  'id, nombre, email, password_hash, google_id, rol, creado_en';

export async function findByEmail(email: string): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `SELECT ${COLUMNAS} FROM usuarios WHERE email = $1`,
    [email],
  );
  return rows[0] ?? null;
}

export async function findById(id: string): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `SELECT ${COLUMNAS} FROM usuarios WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findByGoogleId(
  googleId: string,
): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `SELECT ${COLUMNAS} FROM usuarios WHERE google_id = $1`,
    [googleId],
  );
  return rows[0] ?? null;
}

export async function vincularGoogleId(
  id: string,
  googleId: string,
): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `UPDATE usuarios SET google_id = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, googleId],
  );
  return rows[0] ?? null;
}

export async function crear(input: CrearUsuarioInput): Promise<UsuarioEntity> {
  const { rows } = await pool.query<UsuarioEntity>(
    `INSERT INTO usuarios (nombre, email, password_hash, google_id, rol)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${COLUMNAS}`,
    [input.nombre, input.email, input.passwordHash, input.googleId, input.rol],
  );
  return rows[0];
}
