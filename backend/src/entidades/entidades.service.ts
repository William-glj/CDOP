import {
  aEntidadPublica,
} from '../dto/entidad.dto.js';
import type {
  ActualizarEntidadDTO,
  CrearEntidadDTO,
  EntidadAdminDTO,
  EntidadPublicoDTO,
  InvitacionDTO,
} from '../dto/entidad.dto.js';
import { aUsuarioPublico } from '../dto/usuario.dto.js';
import type { UsuarioPublicoDTO } from '../dto/usuario.dto.js';
import * as usuariosRepo from '../auth/usuarios.repository.js';
import {
  ConflictError,
  ENTIDAD_SUSPENDIDA,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import type { Rol, UsuarioEntity } from '../types/entities.js';
import * as entidadesRepo from './entidades.repository.js';
import {
  codigoInvitacion,
  esCodigoValido,
  formatearCodigo,
  normalizarCodigo,
} from './invitacion.js';
import * as membresiasRepo from './membresias.repository.js';

/** SUPERADMIN: listado completo de entidades. */
export async function listarTodas(): Promise<EntidadAdminDTO[]> {
  return entidadesRepo.listar();
}

/**
 * CLIENTE: entidades activas a las que está vinculado (membresía), para el
 * selector. Ya no devuelve todas las entidades de la plataforma.
 */
export async function listarActivas(usuarioId: string): Promise<EntidadPublicoDTO[]> {
  const entidades = await membresiasRepo.listarEntidadesDeUsuario(usuarioId);
  return entidades.filter((entidad) => entidad.activa).map(aEntidadPublica);
}

/**
 * CLIENTE: se une a una entidad escribiendo (o escaneando) su código de
 * invitación. Es idempotente: si ya era miembro, simplemente la devuelve.
 */
export async function unirsePorCodigo(
  usuarioId: string,
  texto: string,
): Promise<EntidadPublicoDTO> {
  const codigo = normalizarCodigo(texto);
  const noExiste = new NotFoundError('No hay ningún centro con ese código. Revisa que esté bien escrito.');
  if (!esCodigoValido(codigo)) throw noExiste;

  const entidad = (await entidadesRepo.listar()).find((e) => codigoInvitacion(e) === codigo);
  if (!entidad) throw noExiste;
  if (!entidad.activa) {
    throw new ForbiddenError('Este centro está suspendido temporalmente', ENTIDAD_SUSPENDIDA);
  }

  await membresiasRepo.asignar(usuarioId, entidad.id);
  return aEntidadPublica(entidad);
}

/** GESTOR / SUPERADMIN: código de invitación de una entidad para compartirlo. */
export async function invitacionDeEntidad(entidadId: string): Promise<InvitacionDTO> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
  return { codigo: formatearCodigo(codigoInvitacion(entidad)) };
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

/** Clientes vinculados a una entidad (para SUPERADMIN). */
export async function listarClientes(entidadId: string): Promise<UsuarioPublicoDTO[]> {
  await asegurarEntidad(entidadId);
  const usuarios = await membresiasRepo.listarClientesDeEntidad(entidadId);
  return usuarios.map(aUsuarioPublico);
}

/** Vincula un CLIENTE a una entidad (membresía N:M). */
export async function asignarCliente(
  entidadId: string,
  usuarioId: string,
): Promise<UsuarioPublicoDTO> {
  await asegurarEntidad(entidadId);
  const usuario = await usuariosRepo.findById(usuarioId);
  if (!usuario) {
    throw new NotFoundError('Usuario no encontrado');
  }
  if (usuario.rol !== 'CLIENTE') {
    throw new ForbiddenError('Solo se pueden asignar clientes a una entidad');
  }

  await membresiasRepo.asignar(usuario.id, entidadId);
  return aUsuarioPublico(usuario);
}

/** Desvincula un CLIENTE de una entidad. */
export async function revocarCliente(entidadId: string, usuarioId: string): Promise<void> {
  await asegurarEntidad(entidadId);
  const usuario = await usuariosRepo.findById(usuarioId);
  if (!usuario) {
    throw new NotFoundError('Usuario no encontrado');
  }
  await membresiasRepo.revocar(usuario.id, entidadId);
}

async function asegurarEntidad(entidadId: string): Promise<void> {
  const entidad = await entidadesRepo.findById(entidadId);
  if (!entidad) {
    throw new NotFoundError('Entidad no encontrada');
  }
}
