import {
  aHallazgoPublico,
} from '../dto/hallazgo.dto.js';
import type {
  CrearHallazgoDTO,
  HallazgoAdminDTO,
  HallazgoPublicoDTO,
} from '../dto/hallazgo.dto.js';
import { NotFoundError } from '../http/errores.js';
import * as hallazgosRepo from './hallazgos.repository.js';

export async function registrarHallazgo(
  conserjeId: string,
  input: CrearHallazgoDTO,
): Promise<HallazgoAdminDTO> {
  return hallazgosRepo.crear({
    conserjeId,
    categoria: input.categoria,
    descripcionPublica: input.descripcion_publica,
    notaPrivada: input.nota_privada,
    zonaEncuentro: input.zona_encuentro,
    fechaEncuentro: input.fecha_encuentro,
    imagen: input.imagen ?? null,
  });
}

export async function listarHallazgosPublicos(): Promise<HallazgoPublicoDTO[]> {
  const hallazgos = await hallazgosRepo.listar();
  return hallazgos.map(aHallazgoPublico);
}

export async function listarHallazgosAdmin(): Promise<HallazgoAdminDTO[]> {
  return hallazgosRepo.listar();
}

export async function obtenerHallazgoPublico(
  id: string,
): Promise<HallazgoPublicoDTO> {
  const hallazgo = await hallazgosRepo.findById(id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  return aHallazgoPublico(hallazgo);
}

export async function obtenerHallazgoAdmin(id: string): Promise<HallazgoAdminDTO> {
  const hallazgo = await hallazgosRepo.findById(id);
  if (!hallazgo) {
    throw new NotFoundError('Hallazgo no encontrado');
  }
  return hallazgo;
}
