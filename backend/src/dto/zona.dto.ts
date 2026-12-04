import { z } from 'zod';
import type { ZonaEntity } from '../types/entities.js';

export const crearZonaSchema = z.object({
  // Requerido solo para SUPERADMIN (que crea en cualquier entidad); el GESTOR
  // crea siempre dentro de la suya y no necesita enviarlo.
  entidad_id: z.string().uuid().optional(),
  nombre: z.string().trim().min(1).max(100),
  descripcion: z.string().trim().max(300).optional(),
});

export type CrearZonaDTO = z.infer<typeof crearZonaSchema>;

export const actualizarZonaSchema = z.object({
  nombre: z.string().trim().min(1).max(100).optional(),
  descripcion: z.string().trim().max(300).optional(),
});

export type ActualizarZonaDTO = z.infer<typeof actualizarZonaSchema>;

/** La zona no contiene datos sensibles: se expone tal cual. */
export type ZonaDTO = ZonaEntity;
