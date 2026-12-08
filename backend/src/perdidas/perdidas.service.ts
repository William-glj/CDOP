import type { CrearPerdidaDTO, PerdidaDTO } from '../dto/perdida.dto.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import * as perdidasRepo from './perdidas.repository.js';

export async function crearPerdida(
  alumnoId: string,
  input: CrearPerdidaDTO,
): Promise<PerdidaDTO> {
  return perdidasRepo.crear({
    alumnoId,
    categoria: input.categoria,
    descripcion: input.descripcion,
    fechaEstimada: input.fecha_estimada ?? null,
    zonasPosibles: input.zonas_posibles,
    imagen: input.imagen ?? null,
  });
}

export async function listarMisPerdidas(alumnoId: string): Promise<PerdidaDTO[]> {
  return perdidasRepo.listarPorAlumno(alumnoId);
}

export async function obtenerPerdida(
  alumnoId: string,
  perdidaId: string,
): Promise<PerdidaDTO> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.alumno_id !== alumnoId) {
    throw new ForbiddenError('No tienes permiso sobre esta pérdida');
  }
  return perdida;
}

export async function editarPerdida(
  alumnoId: string,
  perdidaId: string,
  input: CrearPerdidaDTO,
): Promise<PerdidaDTO> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.alumno_id !== alumnoId) {
    throw new ForbiddenError('No tienes permiso sobre esta pérdida');
  }
  if (perdida.estado !== 'ABIERTA') {
    throw new BadRequestError('Solo se pueden editar pérdidas abiertas');
  }

  const actualizada = await perdidasRepo.actualizar(perdidaId, {
    categoria: input.categoria,
    descripcion: input.descripcion,
    fechaEstimada: input.fecha_estimada ?? null,
    zonasPosibles: input.zonas_posibles,
    // Si no se envía `imagen` se conserva la actual; `null` la elimina.
    imagen: input.imagen === undefined ? perdida.imagen : input.imagen,
  });
  if (!actualizada) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  return actualizada;
}

export async function cerrarPerdida(
  alumnoId: string,
  perdidaId: string,
): Promise<PerdidaDTO> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.alumno_id !== alumnoId) {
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
