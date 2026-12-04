import type {
  ActualizarZonaDTO,
  CrearZonaDTO,
  ZonaDTO,
} from '../dto/zona.dto.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import type { Rol } from '../types/entities.js';
import * as zonasRepo from './zonas.repository.js';

export interface ActorZona {
  rol: Rol;
  entidadId: string | null;
}

/** Lista todas las zonas de una entidad (GESTOR/SUPERADMIN). */
export async function listarZonas(entidadId: string): Promise<ZonaDTO[]> {
  return zonasRepo.listarPorEntidad(entidadId);
}

/** Lista las zonas activas de una entidad (CLIENTE). */
export async function listarZonasActivas(entidadId: string): Promise<ZonaDTO[]> {
  return zonasRepo.listarActivasPorEntidad(entidadId);
}

function resolverEntidad(input: CrearZonaDTO, actor: ActorZona): string {
  if (actor.rol === 'SUPERADMIN') {
    if (!input.entidad_id) {
      throw new BadRequestError('El superadmin debe indicar entidad_id');
    }
    return input.entidad_id;
  }
  if (!actor.entidadId) {
    throw new ForbiddenError('No tienes una entidad asignada');
  }
  return actor.entidadId;
}

export async function crearZona(input: CrearZonaDTO, actor: ActorZona): Promise<ZonaDTO> {
  const entidadId = resolverEntidad(input, actor);
  return zonasRepo.crear({
    entidadId,
    nombre: input.nombre,
    descripcion: input.descripcion ?? null,
  });
}

async function zonaDelActor(zonaId: string, actor: ActorZona): Promise<ZonaDTO> {
  const zona = await zonasRepo.findById(zonaId);
  if (!zona) {
    throw new NotFoundError('Zona no encontrada');
  }
  if (actor.rol === 'GESTOR' && zona.entidad_id !== actor.entidadId) {
    throw new ForbiddenError('No tienes permiso sobre esta zona');
  }
  return zona;
}

export async function actualizarZona(
  zonaId: string,
  input: ActualizarZonaDTO,
  actor: ActorZona,
): Promise<ZonaDTO> {
  await zonaDelActor(zonaId, actor);
  const actualizada = await zonasRepo.actualizar(zonaId, input);
  if (!actualizada) {
    throw new NotFoundError('Zona no encontrada');
  }
  return actualizada;
}

export async function desactivarZona(zonaId: string, actor: ActorZona): Promise<ZonaDTO> {
  const zona = await zonaDelActor(zonaId, actor);
  const desactivada = await zonasRepo.actualizarActiva(zonaId, false);
  return desactivada ?? zona;
}

export async function activarZona(zonaId: string, actor: ActorZona): Promise<ZonaDTO> {
  const zona = await zonaDelActor(zonaId, actor);
  const activada = await zonasRepo.actualizarActiva(zonaId, true);
  return activada ?? zona;
}
