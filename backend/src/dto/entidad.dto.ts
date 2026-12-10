import { z } from 'zod';
import type { EntidadEntity } from '../types/entities.js';

export const crearEntidadSchema = z.object({
  nombre: z.string().trim().min(1).max(200),
  tipo: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El slug solo admite minúsculas, números y guiones'),
});

export type CrearEntidadDTO = z.infer<typeof crearEntidadSchema>;

export const actualizarEntidadSchema = crearEntidadSchema.partial();

export type ActualizarEntidadDTO = z.infer<typeof actualizarEntidadSchema>;

/** Alta de un cliente en una entidad mediante su código de invitación. */
export const unirseSchema = z.object({
  codigo: z.string().trim().min(1, 'Escribe el código del centro').max(32),
});

/** Código de invitación de una entidad, ya formateado (`XXXX-XXXX`). */
export interface InvitacionDTO {
  codigo: string;
}

/** Vista pública de una entidad (selector del cliente): sin metadatos internos. */
export type EntidadPublicoDTO = Pick<EntidadEntity, 'id' | 'nombre' | 'tipo' | 'slug'>;

/** Vista completa para SUPERADMIN / GESTOR. */
export type EntidadAdminDTO = EntidadEntity;

export function aEntidadPublica(entidad: EntidadEntity): EntidadPublicoDTO {
  return {
    id: entidad.id,
    nombre: entidad.nombre,
    tipo: entidad.tipo,
    slug: entidad.slug,
  };
}
