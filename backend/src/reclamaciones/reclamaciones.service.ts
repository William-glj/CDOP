import { withTransaction } from '../db/pool.js';
import type {
  CrearReclamacionDTO,
  ReclamacionDTO,
  ReclamacionDetalleDTO,
} from '../dto/reclamacion.dto.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import * as hallazgosRepo from '../hallazgos/hallazgos.repository.js';
import * as perdidasRepo from '../perdidas/perdidas.repository.js';
import * as reclamacionesRepo from './reclamaciones.repository.js';

export async function crearReclamacion(
  alumnoId: string,
  input: CrearReclamacionDTO,
): Promise<ReclamacionDTO> {
  const perdida = await perdidasRepo.findById(input.perdida_id);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.alumno_id !== alumnoId) {
    throw new ForbiddenError('La pérdida no te pertenece');
  }

  const hallazgo = await hallazgosRepo.findById(input.hallazgo_id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  if (hallazgo.estado !== 'EN_CUSTODIA') {
    throw new ConflictError('El hallazgo ya no está disponible para reclamar');
  }

  const yaExiste = await reclamacionesRepo.existe(input.perdida_id, input.hallazgo_id);
  if (yaExiste) {
    throw new ConflictError('Ya existe una reclamación para esta pérdida y hallazgo');
  }

  return reclamacionesRepo.crear({
    perdidaId: input.perdida_id,
    hallazgoId: input.hallazgo_id,
    alumnoId,
    respuestaVerificacion: input.respuesta_verificacion,
  });
}

export async function listarMisReclamaciones(
  alumnoId: string,
): Promise<ReclamacionDTO[]> {
  return reclamacionesRepo.listarPorAlumno(alumnoId);
}

export async function listarTodas(): Promise<ReclamacionDTO[]> {
  return reclamacionesRepo.listarTodas();
}

export async function obtenerDetalle(
  reclamacionId: string,
): Promise<ReclamacionDetalleDTO> {
  const reclamacion = await reclamacionesRepo.findById(reclamacionId);
  if (!reclamacion) {
    throw new NotFoundError('Reclamación no encontrada');
  }

  const [perdida, hallazgo] = await Promise.all([
    perdidasRepo.findById(reclamacion.perdida_id),
    hallazgosRepo.findById(reclamacion.hallazgo_id),
  ]);

  if (!perdida || !hallazgo) {
    throw new NotFoundError('Datos asociados a la reclamación no encontrados');
  }

  return { reclamacion, perdida, hallazgo };
}

export async function aprobarReclamacion(
  reclamacionId: string,
): Promise<ReclamacionDTO> {
  return withTransaction(async (client) => {
    // Lectura sin bloqueo para localizar el hallazgo vinculado.
    const reclamacionInicial = await reclamacionesRepo.findById(reclamacionId, client);
    if (!reclamacionInicial) {
      throw new NotFoundError('Reclamación no encontrada');
    }

    // Bloquear el hallazgo PRIMERO para serializar aprobaciones concurrentes
    // (evita deadlock al rechazar el resto de reclamaciones del mismo hallazgo).
    const hallazgo = await hallazgosRepo.findByIdForUpdate(client, reclamacionInicial.hallazgo_id);
    if (!hallazgo) {
      throw new NotFoundError('Hallazgo no encontrado');
    }
    if (hallazgo.estado !== 'EN_CUSTODIA') {
      throw new ConflictError('El hallazgo ya fue asignado a otra reclamación');
    }

    const reclamacion = await reclamacionesRepo.findByIdForUpdate(client, reclamacionId);
    if (!reclamacion) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    if (reclamacion.estado !== 'PENDIENTE') {
      throw new ConflictError('Solo se pueden aprobar reclamaciones pendientes');
    }

    await hallazgosRepo.actualizarEstado(hallazgo.id, 'RESERVADO', client);
    const aprobada = await reclamacionesRepo.marcarAprobada(reclamacion.id, client);
    await reclamacionesRepo.rechazarPendientesDeHallazgo(
      hallazgo.id,
      reclamacion.id,
      client,
    );

    if (!aprobada) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    return aprobada;
  });
}

export async function rechazarReclamacion(
  reclamacionId: string,
): Promise<ReclamacionDTO> {
  return withTransaction(async (client) => {
    const reclamacion = await reclamacionesRepo.findByIdForUpdate(client, reclamacionId);
    if (!reclamacion) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    if (reclamacion.estado !== 'PENDIENTE') {
      throw new ConflictError('Solo se pueden rechazar reclamaciones pendientes');
    }

    const rechazada = await reclamacionesRepo.marcarRechazada(reclamacion.id, client);
    if (!rechazada) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    return rechazada;
  });
}

export async function confirmarEntrega(
  reclamacionId: string,
): Promise<ReclamacionDTO> {
  return withTransaction(async (client) => {
    const reclamacionInicial = await reclamacionesRepo.findById(reclamacionId, client);
    if (!reclamacionInicial) {
      throw new NotFoundError('Reclamación no encontrada');
    }

    // Orden consistente de bloqueo: hallazgo -> reclamación -> pérdida.
    const hallazgo = await hallazgosRepo.findByIdForUpdate(client, reclamacionInicial.hallazgo_id);
    if (!hallazgo) {
      throw new NotFoundError('Hallazgo no encontrado');
    }

    const reclamacion = await reclamacionesRepo.findByIdForUpdate(client, reclamacionId);
    if (!reclamacion) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    if (reclamacion.estado !== 'APROBADA') {
      throw new BadRequestError('La reclamación debe estar aprobada antes de la entrega');
    }
    if (reclamacion.fecha_entrega !== null) {
      throw new ConflictError('La entrega ya fue confirmada');
    }

    await hallazgosRepo.actualizarEstado(hallazgo.id, 'ENTREGADO', client);
    await perdidasRepo.actualizarEstado(reclamacion.perdida_id, 'RESUELTA', client);
    const entregada = await reclamacionesRepo.confirmarEntrega(reclamacion.id, client);

    if (!entregada) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    return entregada;
  });
}
