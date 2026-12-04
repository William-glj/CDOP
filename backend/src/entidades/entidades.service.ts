import {
  aEntidadPublica,
} from '../dto/entidad.dto.js';
import type {
  ActualizarEntidadDTO,
  CrearEntidadDTO,
  EntidadAdminDTO,
  EntidadPublicoDTO,
} from '../dto/entidad.dto.js';
import * as usuariosRepo from '../auth/usuarios.repository.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import type { Rol, UsuarioEntity } from '../types/entities.js';
import * as entidadesRepo from './entidades.repository.js';

/** SUPERADMIN: listado completo de entidades. */
export async function listarTodas(): Promise<EntidadAdminDTO[]> {
  return entidadesRepo.listar();
}

/** CLIENTE: entidades activas disponibles para el selector. */
export async function listarActivas(): Promise<EntidadPublicoDTO[]> {
  const entidades = await entidadesRepo.listarActivas();
  return entidades.map(aEntidadPublica);
}

/** La entidad propia de un GESTOR. */
export async function obtenerPropia(entidadId: string): Promise<EntidadAdminDTO> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
  return entidad;
}

/** Detalle de una entidad: SUPERADMIN accede a cualquiera, GESTOR solo a la suya. */
export async function obtenerEntidad(
  entidadId: string,
  actor: { rol: Rol; entidadId: string | null },
): Promise<EntidadAdminDTO> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
  if (actor.rol === 'GESTOR' && entidad.id !== actor.entidadId) {
    throw new ForbiddenError('No tienes permiso sobre esta entidad');
  }
  return entidad;
}

export async function crearEntidad(input: CrearEntidadDTO): Promise<EntidadAdminDTO> {
  const porSlug = await entidadesRepo.findBySlug(input.slug);
  if (porSlug) {
    throw new ConflictError('Ya existe una entidad con ese slug');
  }
  return entidadesRepo.crear(input);
}

export async function actualizarEntidad(
  entidadId: string,
  input: ActualizarEntidadDTO,
  actor: { rol: Rol; entidadId: string | null },
): Promise<EntidadAdminDTO> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
  if (actor.rol === 'GESTOR' && entidad.id !== actor.entidadId) {
    throw new ForbiddenError('No tienes permiso sobre esta entidad');
  }

  if (input.slug && input.slug !== entidad.slug) {
    const porSlug = await entidadesRepo.findBySlug(input.slug);
    if (porSlug && porSlug.id !== entidad.id) {
      throw new ConflictError('Ya existe una entidad con ese slug');
    }
  }

  const actualizada = await entidadesRepo.actualizar(entidadId, input);
  if (!actualizada) {
    throw new NotFoundError('Entidad no encontrada');
  }
  return actualizada;
}

export async function suspenderEntidad(entidadId: string): Promise<EntidadAdminDTO> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
  const suspendida = await entidadesRepo.actualizarActiva(entidadId, false);
  return suspendida ?? entidad;
}

export async function reactivarEntidad(entidadId: string): Promise<EntidadAdminDTO> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
  const activada = await entidadesRepo.actualizarActiva(entidadId, true);
  return activada ?? entidad;
}

/** Gestores de una entidad (para SUPERADMIN). */
export async function listarGestores(entidadId: string): Promise<UsuarioEntity[]> {
  await asegurarEntidad(entidadId);
  const usuarios = await usuariosRepo.listarPorEntidad(entidadId);
  return usuarios.filter((u) => u.rol === 'GESTOR');
}

/** Nombra GESTOR a un usuario y lo asigna a la entidad indicada. */
export async function asignarGestor(
  entidadId: string,
  usuarioId: string,
): Promise<UsuarioEntity> {
  await asegurarEntidad(entidadId);
  const usuario = await usuariosRepo.findById(usuarioId);
  if (!usuario) {
    throw new NotFoundError('Usuario no encontrado');
  }

  const asignado = await usuariosRepo.promoverAGestor(usuario.id, entidadId);
  return asignado ?? usuario;
}

/** Revoca el rol GESTOR de un usuario (si pertenece a la entidad). */
export async function revocarGestor(
  entidadId: string,
  usuarioId: string,
): Promise<UsuarioEntity> {
  await asegurarEntidad(entidadId);
  const usuario = await usuariosRepo.findById(usuarioId);
  if (!usuario) {
    throw new NotFoundError('Usuario no encontrado');
  }
  if (usuario.entidad_id !== entidadId || usuario.rol !== 'GESTOR') {
    throw new ForbiddenError('El usuario no es gestor de esta entidad');
  }

  const revocado = await usuariosRepo.degradarACliente(usuario.id);
  return revocado ?? usuario;
}

async function asegurarEntidad(entidadId: string): Promise<void> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
}
