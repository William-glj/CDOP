import { aHallazgoPublico } from '../dto/hallazgo.dto.js';
import type {
  CrearHallazgoDTO,
  HallazgoAdminDTO,
  HallazgoPublicoDTO,
} from '../dto/hallazgo.dto.js';
import { ForbiddenError, NotFoundError } from '../http/errores.js';
import type { EstadoHallazgo } from '../types/entities.js';
import * as hallazgosRepo from './hallazgos.repository.js';

export async function registrarHallazgo(
  gestorId: string,
  entidadId: string,
  input: CrearHallazgoDTO,
): Promise<HallazgoAdminDTO> {
  return hallazgosRepo.crear({
    entidadId,
    zonaId: input.zona_id,
    gestorId,
    categoria: input.categoria,
    descripcionPublica: input.descripcion_publica,
    notaPrivada: input.nota_privada,
    fechaEncuentro: input.fecha_encuentro,
    imagen: input.imagen ?? null,
  });
}

/** Vista pública (CLIENTE) scoped a su entidad activa, sin `nota_privada`. */
export async function listarHallazgosPublicos(
  entidadId: string,
): Promise<HallazgoPublicoDTO[]> {
  const hallazgos = await hallazgosRepo.listarPorEntidad(entidadId);
  return hallazgos.map(aHallazgoPublico);
}

/** Vista administrativa (GESTOR/SUPERADMIN) con `nota_privada`. */
export async function listarHallazgosAdmin(
  entidadId: string | null,
): Promise<HallazgoAdminDTO[]> {
  return entidadId
    ? hallazgosRepo.listarPorEntidad(entidadId)
    : hallazgosRepo.listar();
}

export async function obtenerHallazgoPublico(
  id: string,
  entidadId: string,
): Promise<HallazgoPublicoDTO> {
  const hallazgo = await hallazgosRepo.findById(id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  if (hallazgo.entidad_id !== entidadId) {
    throw new ForbiddenError('No tienes acceso a este hallazgo');
  }
  return aHallazgoPublico(hallazgo);
}

export async function obtenerHallazgoAdmin(
  id: string,
  entidadId: string | null,
): Promise<HallazgoAdminDTO> {
  const hallazgo = await hallazgosRepo.findById(id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  if (entidadId && hallazgo.entidad_id !== entidadId) {
    throw new ForbiddenError('No tienes acceso a este hallazgo');
  }
  return hallazgo;
}

/** SUPERADMIN: corrige el estado de un hallazgo. */
export async function actualizarEstadoAdmin(
  id: string,
  estado: EstadoHallazgo,
): Promise<HallazgoAdminDTO> {
  const actualizado = await hallazgosRepo.actualizarEstado(id, estado);
  if (!actualizado) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  return actualizado;
}

/** SUPERADMIN: elimina definitivamente un hallazgo (y sus reclamaciones en cascada). */
export async function eliminarHallazgo(id: string): Promise<void> {
  const eliminado = await hallazgosRepo.eliminar(id);
  if (!eliminado) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
}
