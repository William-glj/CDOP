// Cliente HTTP para el recurso `zonas`.
import { id, peticion } from '../core/apiClient';
import type { Zona, ZonaInput } from '../types/entities';

export const zonasService = {
  // Para GESTOR (usa su entidad del JWT) y CLIENTE (usa la entidad activa).
  listar: () => peticion<Zona[]>('/api/zonas'),
  // Para SUPERADMIN: zonas de una entidad concreta.
  listarDe: (entidadId: string) => peticion<Zona[]>(`/api/zonas?entidad_id=${id(entidadId)}`),
  crear: (datos: ZonaInput) => peticion<Zona>('/api/zonas', 'POST', datos),
  actualizar: (zonaId: string, datos: ZonaInput) =>
    peticion<Zona>(`/api/zonas/${id(zonaId)}`, 'PATCH', datos),
  desactivar: (zonaId: string) => peticion<Zona>(`/api/zonas/${id(zonaId)}/desactivar`, 'POST'),
  activar: (zonaId: string) => peticion<Zona>(`/api/zonas/${id(zonaId)}/activar`, 'POST'),
};
