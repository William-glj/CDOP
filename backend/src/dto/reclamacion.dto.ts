import { z } from 'zod';
import type { PerdidaEntity, ReclamacionEntity } from '../types/entities.js';
import type { HallazgoAdminDTO, HallazgoPublicoDTO } from './hallazgo.dto.js';

export const crearReclamacionSchema = z.object({
  hallazgo_id: z.string().uuid(),
  perdida_id: z.string().uuid().optional(),
  respuesta_verificacion: z.string().trim().min(1),
});

export type CrearReclamacionDTO = z.infer<typeof crearReclamacionSchema>;

/** La reclamación no contiene `nota_privada`: se expone sin sanitizar. */
export type ReclamacionDTO = ReclamacionEntity;

/**
 * Reclamación del propio cliente con lo necesario para pintarla: la vista
 * pública del objeto (nunca la nota privada) y el nombre de su entidad, aunque
 * no sea la entidad activa del cliente.
 */
export interface MiReclamacionDTO extends ReclamacionDTO {
  hallazgo: HallazgoPublicoDTO | null;
  entidad_nombre: string;
}

/** Identificación mínima del usuario reclamante. */
export interface ReclamanteDTO {
  id: string;
  nombre: string;
}

/** Vista de revisión para el gestor: reclamación + hallazgo (con nota) + pérdida. */
export interface ReclamacionDetalleDTO {
  reclamacion: ReclamacionEntity;
  perdida: PerdidaEntity | null;
  hallazgo: HallazgoAdminDTO;
  /** Nombre del cliente que realizó la reclamación. */
  reclamante: ReclamanteDTO | null;
  /** Puntos de compatibilidad entre la pérdida y el hallazgo (motor de matching). */
  puntuacionCompatibilidad: number;
}
