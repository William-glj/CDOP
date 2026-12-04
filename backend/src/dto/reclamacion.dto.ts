import { z } from 'zod';
import type { PerdidaEntity, ReclamacionEntity } from '../types/entities.js';
import type { HallazgoAdminDTO } from './hallazgo.dto.js';

export const crearReclamacionSchema = z.object({
  hallazgo_id: z.string().uuid(),
  perdida_id: z.string().uuid().optional(),
  respuesta_verificacion: z.string().trim().min(1),
});

export type CrearReclamacionDTO = z.infer<typeof crearReclamacionSchema>;

/** La reclamación no contiene `nota_privada`: se expone sin sanitizar. */
export type ReclamacionDTO = ReclamacionEntity;

/** Vista de revisión para el gestor: reclamación + hallazgo (con nota) + pérdida. */
export interface ReclamacionDetalleDTO {
  reclamacion: ReclamacionEntity;
  perdida: PerdidaEntity | null;
  hallazgo: HallazgoAdminDTO;
}
