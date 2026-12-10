import type { CrearPerdidaDTO, PerdidaDTO } from '../dto/perdida.dto.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import type { EstadoPerdida } from '../types/entities.js';
import * as perdidasRepo from './perdidas.repository.js';

export async function crearPerdida(
  usuarioId: string,
  entidadId: string,
  input: CrearPerdidaDTO,
): Promise<PerdidaDTO> {
  return perdidasRepo.crear({
    entidadId,
    zonaId: input.zona_id ?? null,
    usuarioId,
    categoria: input.categoria,
    descripcion: input.descripcion,
    fechaEstimada: input.fecha_estimada ?? null,
    imagen: input.imagen ?? null,
  });
}

export async function listarMisPerdidas(usuarioId: string): Promise<PerdidaDTO[]> {
  return perdidasRepo.listarPorUsuario(usuarioId);
}

/** SUPERADMIN: listado global de pérdidas. */
export async function listarTodas(): Promise<PerdidaDTO[]> {
  return perdidasRepo.listarTodas();
}

/** SUPERADMIN: corrige el estado de una pérdida. */
export async function actualizarEstadoAdmin(
  perdidaId: string,
  estado: EstadoPerdida,
): Promise<PerdidaDTO> {
  const actualizada = await perdidasRepo.actualizarEstado(perdidaId, estado);
  if (!actualizada) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  return actualizada;
}

export async function obtenerPerdida(
  usuarioId: string,
  perdidaId: string,
): Promise<PerdidaDTO> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.usuario_id !== usuarioId) {
    throw new ForbiddenError('No tienes permiso sobre esta pérdida');
  }
  return perdida;
}

export async function editarPerdida(
  usuarioId: string,
  perdidaId: string,
  input: CrearPerdidaDTO,
): Promise<PerdidaDTO> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.usuario_id !== usuarioId) {
    throw new ForbiddenError('No tienes permiso sobre esta pérdida');
  }
  if (perdida.estado !== 'ABIERTA') {
    throw new BadRequestError('Solo se pueden editar pérdidas abiertas');
  }

  const actualizada = await perdidasRepo.actualizar(perdidaId, {
    categoria: input.categoria,
    descripcion: input.descripcion,
    fechaEstimada: input.fecha_estimada ?? null,
    zonaId: input.zona_id ?? null,
    // Si no se envía `imagen` se conserva la actual; `null` la elimina.
    imagen: input.imagen === undefined ? perdida.imagen : input.imagen,
  });
  if (!actualizada) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  return actualizada;
}

/** SUPERADMIN: elimina definitivamente una pérdida (con sus vinculaciones). */
export async function eliminarPerdida(perdidaId: string): Promise<void> {
  const eliminada = await perdidasRepo.eliminar(perdidaId);
  if (!eliminada) {
    throw new NotFoundError('Pérdida no encontrada');
  }
}

export async function cerrarPerdida(
  usuarioId: string,
  perdidaId: string,
): Promise<PerdidaDTO> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.usuario_id !== usuarioId) {
    throw new ForbiddenError('No tienes permiso sobre esta pérdida');
  }
  if (perdida.estado !== 'ABIERTA') {
    throw new BadRequestError('Solo se pueden cerrar pérdidas abiertas');
  }

  const actualizada = await perdidasRepo.actualizarEstado(perdidaId, 'CERRADA');
  if (!actualizada) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  return actualizada;
}
