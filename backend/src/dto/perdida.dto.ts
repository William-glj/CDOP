import { z } from 'zod';
import type { PerdidaEntity } from '../types/entities.js';
import { imagenSchema } from './imagen.dto.js';

export const crearPerdidaSchema = z.object({
  categoria: z.string().trim().min(1).max(100),
  descripcion: z.string().trim().min(1),
  fecha_estimada: z.iso.date().optional(),
  zonas_posibles: z.array(z.string().trim().min(1)).min(1),
  imagen: imagenSchema.optional(),
});

export type CrearPerdidaDTO = z.infer<typeof crearPerdidaSchema>;

/** La pérdida no contiene datos sensibles: se expone tal cual al propietario. */
export type PerdidaDTO = PerdidaEntity;
