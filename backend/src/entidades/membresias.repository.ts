import { pool } from '../db/pool.js';
import type { EntidadEntity, UsuarioEntity } from '../types/entities.js';

/** Indica si un usuario es miembro de una entidad. */
export async function pertenece(usuarioId: string, entidadId: string): Promise<boolean> {
  const { rows } = await pool.query<{ existe: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM usuarios_entidades
       WHERE usuario_id = $1 AND entidad_id = $2
     ) AS existe`,
    [usuarioId, entidadId],
  );
  return rows[0]?.existe ?? false;
}

/** Entidades a las que está vinculado un usuario (membresía). */
export async function listarEntidadesDeUsuario(usuarioId: string): Promise<EntidadEntity[]> {
  const { rows } = await pool.query<EntidadEntity>(
    `SELECT e.id, e.nombre, e.tipo, e.slug, e.activa, e.creado_en
       FROM usuarios_entidades ue
       JOIN entidades e ON e.id = ue.entidad_id
      WHERE ue.usuario_id = $1
      ORDER BY e.nombre ASC`,
    [usuarioId],
  );
  return rows;
}

/** Clientes (usuarios con rol CLIENTE) vinculados a una entidad. */
export async function listarClientesDeEntidad(entidadId: string): Promise<UsuarioEntity[]> {
  const { rows } = await pool.query<UsuarioEntity>(
    `SELECT u.id, u.nombre, u.email, u.password_hash, u.google_id, u.rol, u.entidad_id, u.creado_en
       FROM usuarios_entidades ue
       JOIN usuarios u ON u.id = ue.usuario_id
      WHERE ue.entidad_id = $1 AND u.rol = 'CLIENTE'
      ORDER BY u.creado_en ASC`,
    [entidadId],
  );
  return rows;
}

/** Vincula a un usuario con una entidad (idempotente). */
export async function asignar(usuarioId: string, entidadId: string): Promise<void> {
  await pool.query(
    `INSERT INTO usuarios_entidades (usuario_id, entidad_id)
     VALUES ($1, $2)
     ON CONFLICT (usuario_id, entidad_id) DO NOTHING`,
    [usuarioId, entidadId],
  );
}

/** Desvincula a un usuario de una entidad. Devuelve true si existía el vínculo. */
export async function revocar(usuarioId: string, entidadId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `DELETE FROM usuarios_entidades WHERE usuario_id = $1 AND entidad_id = $2`,
    [usuarioId, entidadId],
  );
  return (rowCount ?? 0) > 0;
}
