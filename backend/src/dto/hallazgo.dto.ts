import { z } from 'zod';
import type { HallazgoEntity } from '../types/entities.js';
import { imagenSchema } from './imagen.dto.js';

export const crearHallazgoSchema = z.object({
  categoria: z.string().trim().min(1).max(100),
  descripcion_publica: z.string().trim().min(1),
  nota_privada: z.string().trim().min(1),
  zona_encuentro: z.string().trim().min(1),
  fecha_encuentro: z.iso.date(),
  imagen: imagenSchema.optional(),
});

export type CrearHallazgoDTO = z.infer<typeof crearHallazgoSchema>;

/**
 * REGLA CRÍTICA DE PRIVACIDAD: la vista pública para el rol ALUMNO jamás debe
 * contener `nota_privada`.
 */
export type HallazgoPublicoDTO = Omit<HallazgoEntity, 'nota_privada'>;

/** Vista completa, exclusiva del rol CONSERJERIA (incluye `nota_privada`). */
export type HallazgoAdminDTO = HallazgoEntity;

/** Sanitiza un hallazgo eliminando la nota privada antes de exponerlo. */
export function aHallazgoPublico(hallazgo: HallazgoEntity): HallazgoPublicoDTO {
  const { nota_privada: _ignorada, ...publico } = hallazgo;
  return publico;
}
