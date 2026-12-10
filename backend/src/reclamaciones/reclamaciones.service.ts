import { withTransaction } from '../db/pool.js';
import * as usuariosRepo from '../auth/usuarios.repository.js';
import { calcularPuntuacion } from '../coincidencias/coincidencias.service.js';
import type {
  CrearReclamacionDTO,
  MiReclamacionDTO,
  ReclamacionDTO,
  ReclamacionDetalleDTO,
} from '../dto/reclamacion.dto.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../http/errores.js';
import { aHallazgoPublico } from '../dto/hallazgo.dto.js';
import * as entidadesRepo from '../entidades/entidades.repository.js';
import * as hallazgosRepo from '../hallazgos/hallazgos.repository.js';
import * as perdidasRepo from '../perdidas/perdidas.repository.js';
import type { EstadoReclamacion, ReclamacionEntity } from '../types/entities.js';
import * as reclamacionesRepo from './reclamaciones.repository.js';

function verificarTenant(reclamacion: ReclamacionEntity, entidadId: string | null): void {
  if (entidadId && reclamacion.entidad_id !== entidadId) {
    throw new ForbiddenError('No tienes acceso a esta reclamación');
  }
}

export async function crearReclamacion(
  usuarioId: string,
  entidadId: string,
  input: CrearReclamacionDTO,
): Promise<ReclamacionDTO> {
  const hallazgo = await hallazgosRepo.findById(input.hallazgo_id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  if (hallazgo.entidad_id !== entidadId) {
    throw new ForbiddenError('El hallazgo no pertenece a tu entidad');
  }
  if (hallazgo.estado !== 'EN_CUSTODIA') {
    throw new ConflictError('El hallazgo ya no está disponible para reclamar');
  }

  if (input.perdida_id) {
    const perdida = await perdidasRepo.findById(input.perdida_id);
    if (!perdida) {
      throw new NotFoundError('Pérdida no encontrada');
    }
    if (perdida.usuario_id !== usuarioId) {
      throw new ForbiddenError('La pérdida no te pertenece');
    }
    if (perdida.entidad_id !== entidadId) {
      throw new ForbiddenError('La pérdida no pertenece a tu entidad');
    }
  }

  const yaExiste = await reclamacionesRepo.existe(usuarioId, input.hallazgo_id);
  if (yaExiste) {
    throw new ConflictError('Ya existe una reclamación para este objeto');
  }

  return reclamacionesRepo.crear({
    entidadId,
    perdidaId: input.perdida_id ?? null,
    hallazgoId: input.hallazgo_id,
    usuarioId,
    respuestaVerificacion: input.respuesta_verificacion,
  });
}

/**
 * CLIENTE: sus reclamaciones de todas sus entidades, cada una con la vista
 * pública del objeto y el nombre de la entidad (dos consultas en total, en vez
 * de una petición por objeto desde el navegador).
 */
export async function listarMisReclamaciones(
  usuarioId: string,
): Promise<MiReclamacionDTO[]> {
  const reclamaciones = await reclamacionesRepo.listarPorUsuario(usuarioId);
  const [hallazgos, entidades] = await Promise.all([
    hallazgosRepo.listarPorIds([...new Set(reclamaciones.map((r) => r.hallazgo_id))]),
    entidadesRepo.nombresPorIds([...new Set(reclamaciones.map((r) => r.entidad_id))]),
  ]);
  const hallazgoPorId = new Map(hallazgos.map((hallazgo) => [hallazgo.id, aHallazgoPublico(hallazgo)]));
  return reclamaciones.map((reclamacion) => ({
    ...reclamacion,
    hallazgo: hallazgoPorId.get(reclamacion.hallazgo_id) ?? null,
    entidad_nombre: entidades.get(reclamacion.entidad_id) ?? '',
  }));
}

export async function listarPorEntidad(entidadId: string): Promise<ReclamacionDTO[]> {
  return reclamacionesRepo.listarPorEntidad(entidadId);
}

export async function listarTodas(): Promise<ReclamacionDTO[]> {
  return reclamacionesRepo.listarTodas();
}

/** SUPERADMIN: corrige el estado de una reclamación. */
export async function actualizarEstadoAdmin(
  reclamacionId: string,
  estado: EstadoReclamacion,
): Promise<ReclamacionDTO> {
  const actualizada = await reclamacionesRepo.actualizarEstado(reclamacionId, estado);
  if (!actualizada) {
    throw new NotFoundError('Reclamación no encontrada');
  }
  return actualizada;
}

/** SUPERADMIN: elimina definitivamente una reclamación. */
export async function eliminarReclamacion(reclamacionId: string): Promise<void> {
  const eliminada = await reclamacionesRepo.eliminar(reclamacionId);
  if (!eliminada) {
    throw new NotFoundError('Reclamación no encontrada');
  }
}

export async function obtenerDetalle(
  reclamacionId: string,
  entidadId: string | null,
): Promise<ReclamacionDetalleDTO> {
  const reclamacion = await reclamacionesRepo.findById(reclamacionId);
  if (!reclamacion) {
    throw new NotFoundError('Reclamación no encontrada');
  }
  verificarTenant(reclamacion, entidadId);

  const hallazgo = await hallazgosRepo.findById(reclamacion.hallazgo_id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo asociado no encontrado');
  }

  const perdida = reclamacion.perdida_id
    ? await perdidasRepo.findById(reclamacion.perdida_id)
    : null;

  const reclamante = await usuariosRepo.findById(reclamacion.usuario_id);
  const puntuacionCompatibilidad = perdida
    ? calcularPuntuacion(perdida, hallazgo)
    : 0;

  return {
    reclamacion,
    perdida,
    hallazgo,
    reclamante: reclamante ? { id: reclamante.id, nombre: reclamante.nombre } : null,
    puntuacionCompatibilidad,
  };
}

export async function aprobarReclamacion(
  reclamacionId: string,
  entidadId: string | null,
): Promise<ReclamacionDTO> {
  return withTransaction(async (client) => {
    const reclamacionInicial = await reclamacionesRepo.findById(reclamacionId, client);
    if (!reclamacionInicial) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    verificarTenant(reclamacionInicial, entidadId);

    // Bloquear el hallazgo PRIMERO para serializar aprobaciones concurrentes.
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
  entidadId: string | null,
): Promise<ReclamacionDTO> {
  return withTransaction(async (client) => {
    const reclamacion = await reclamacionesRepo.findByIdForUpdate(client, reclamacionId);
    if (!reclamacion) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    verificarTenant(reclamacion, entidadId);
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
  entidadId: string | null,
): Promise<ReclamacionDTO> {
  return withTransaction(async (client) => {
    const reclamacionInicial = await reclamacionesRepo.findById(reclamacionId, client);
    if (!reclamacionInicial) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    verificarTenant(reclamacionInicial, entidadId);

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
    if (reclamacion.perdida_id) {
      await perdidasRepo.actualizarEstado(reclamacion.perdida_id, 'RESUELTA', client);
    }
    const entregada = await reclamacionesRepo.confirmarEntrega(reclamacion.id, client);

    if (!entregada) {
      throw new NotFoundError('Reclamación no encontrada');
    }
    return entregada;
  });
}
