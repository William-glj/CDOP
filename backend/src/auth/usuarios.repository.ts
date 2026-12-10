import { pool } from '../db/pool.js';
import type { Rol, UsuarioEntity } from '../types/entities.js';

export interface CrearUsuarioInput {
  nombre: string;
  email: string;
  passwordHash: string | null;
  googleId: string | null;
  rol: Rol;
  entidadId: string | null;
}

const COLUMNAS =
  'id, nombre, email, password_hash, google_id, rol, entidad_id, creado_en';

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
    `INSERT INTO usuarios (nombre, email, password_hash, google_id, rol, entidad_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${COLUMNAS}`,
    [
      input.nombre,
      input.email,
      input.passwordHash,
      input.googleId,
      input.rol,
      input.entidadId,
    ],
  );
  return rows[0];
}

/** Lista completa de usuarios (para SUPERADMIN). */
export async function listar(): Promise<UsuarioEntity[]> {
  const { rows } = await pool.query<UsuarioEntity>(
    `SELECT ${COLUMNAS} FROM usuarios ORDER BY creado_en ASC`,
  );
  return rows;
}

/** Lista los usuarios (habitualmente GESTORES) de una entidad. */
export async function listarPorEntidad(entidadId: string): Promise<UsuarioEntity[]> {
  const { rows } = await pool.query<UsuarioEntity>(
    `SELECT ${COLUMNAS} FROM usuarios WHERE entidad_id = $1 ORDER BY creado_en ASC`,
    [entidadId],
  );
  return rows;
}

/**
 * Devuelve (id, nombre) de un conjunto de usuarios. Se usa para enriquecer
 * listados con el nombre del cliente sin hacer una consulta por fila.
 */
export async function listarNombres(
  ids: string[],
): Promise<Array<{ id: string; nombre: string }>> {
  if (ids.length === 0) return [];
  const { rows } = await pool.query<{ id: string; nombre: string }>(
    'SELECT id, nombre FROM usuarios WHERE id = ANY($1::uuid[])',
    [ids],
  );
  return rows;
}

/** Asigna (o reasigna) la entidad de un usuario, p. ej. al nombrar un GESTOR. */
export async function asignarEntidad(
  id: string,
  entidadId: string | null,
): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `UPDATE usuarios SET entidad_id = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, entidadId],
  );
  return rows[0] ?? null;
}

/** Cambia el rol de un usuario (p. ej. promover a GESTOR). */
export async function actualizarRol(
  id: string,
  rol: Rol,
): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `UPDATE usuarios SET rol = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, rol],
  );
  return rows[0] ?? null;
}

/** Promueve a GESTOR y asigna su entidad en una sola operación (respeta el CHECK). */
export async function promoverAGestor(
  id: string,
  entidadId: string,
): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `UPDATE usuarios SET rol = 'GESTOR', entidad_id = $2 WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id, entidadId],
  );
  return rows[0] ?? null;
}

/** Degrada a CLIENTE y desvincula su entidad en una sola operación. */
export async function degradarACliente(id: string): Promise<UsuarioEntity | null> {
  const { rows } = await pool.query<UsuarioEntity>(
    `UPDATE usuarios SET rol = 'CLIENTE', entidad_id = NULL WHERE id = $1 RETURNING ${COLUMNAS}`,
    [id],
  );
  return rows[0] ?? null;
}
