import { aHallazgoPublico } from '../dto/hallazgo.dto.js';
import type { HallazgoPublicoDTO } from '../dto/hallazgo.dto.js';
import { ForbiddenError, NotFoundError } from '../http/errores.js';
import * as hallazgosRepo from '../hallazgos/hallazgos.repository.js';
import * as perdidasRepo from '../perdidas/perdidas.repository.js';
import type { HallazgoEntity, PerdidaEntity } from '../types/entities.js';

export interface CoincidenciaDTO {
  hallazgo: HallazgoPublicoDTO;
  puntuacion: number;
}

export interface CoincidenciaPerdidaDTO {
  perdida: PerdidaEntity;
  puntuacion: number;
}

function normalizar(texto: string): string {
  return texto.trim().toLowerCase();
}

function esMismaFecha(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/**
 * Motor de matching bidireccional (pérdida ↔ hallazgo).
 * Puntúa por coincidencia de categoría, zona y palabras de la descripción.
 */
export function calcularPuntuacion(
  perdida: PerdidaEntity,
  hallazgo: HallazgoEntity,
): number {
  let puntuacion = 0;

  if (normalizar(perdida.categoria) === normalizar(hallazgo.categoria)) {
    puntuacion += 3;
  }

  const zonasPerdida = perdida.zonas_posibles.map(normalizar);
  if (zonasPerdida.includes(normalizar(hallazgo.zona_encuentro))) {
    puntuacion += 2;
  }

  // Compatibilidad de fechas: misma fecha o pérdida anterior al encuentro.
  if (perdida.fecha_estimada && hallazgo.fecha_encuentro) {
    if (esMismaFecha(perdida.fecha_estimada, hallazgo.fecha_encuentro)) {
      puntuacion += 2;
    } else if (perdida.fecha_estimada < hallazgo.fecha_encuentro) {
      puntuacion += 1;
    }
  }

  const palabras = perdida.descripcion
    .toLowerCase()
    .split(/\s+/)
    .filter((palabra) => palabra.length >= 3);
  const descripcionHallazgo = hallazgo.descripcion_publica.toLowerCase();
  for (const palabra of palabras) {
    if (descripcionHallazgo.includes(palabra)) {
      puntuacion += 1;
    }
  }

  return puntuacion;
}

/** Coincidencias de una pérdida contra los hallazgos en custodia (vista pública). */
export function filtrarCoincidencias(
  perdida: PerdidaEntity,
  hallazgos: HallazgoEntity[],
): CoincidenciaDTO[] {
  return hallazgos
    .map((hallazgo) => ({
      hallazgo: aHallazgoPublico(hallazgo),
      puntuacion: calcularPuntuacion(perdida, hallazgo),
    }))
    .filter((coincidencia) => coincidencia.puntuacion > 0)
    .sort((a, b) => b.puntuacion - a.puntuacion);
}

export async function coincidenciasParaPerdida(
  alumnoId: string,
  perdidaId: string,
): Promise<CoincidenciaDTO[]> {
  const perdida = await perdidasRepo.findById(perdidaId);
  if (!perdida) {
    throw new NotFoundError('Pérdida no encontrada');
  }
  if (perdida.alumno_id !== alumnoId) {
    throw new ForbiddenError('No tienes permiso sobre esta pérdida');
  }

  const hallazgos = await hallazgosRepo.listar();
  const enCustodia = hallazgos.filter((hallazgo) => hallazgo.estado === 'EN_CUSTODIA');
  return filtrarCoincidencias(perdida, enCustodia);
}

export async function coincidenciasParaHallazgo(
  hallazgoId: string,
): Promise<CoincidenciaPerdidaDTO[]> {
  const hallazgo = await hallazgosRepo.findById(hallazgoId);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }

  const perdidas = await perdidasRepo.listarTodas();
  const abiertas = perdidas.filter((perdida) => perdida.estado === 'ABIERTA');

  return abiertas
    .map((perdida) => ({
      perdida,
      puntuacion: calcularPuntuacion(perdida, hallazgo),
    }))
    .filter((coincidencia) => coincidencia.puntuacion > 0)
    .sort((a, b) => b.puntuacion - a.puntuacion);
}
