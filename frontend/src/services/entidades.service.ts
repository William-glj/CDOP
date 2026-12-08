// Cliente HTTP para el recurso `entidades`.
import { id, peticion } from '../core/apiClient';
import type { Entidad, EntidadInput, EntidadPublica, Usuario } from '../types/entities';

export const entidadesService = {
  activas: () => peticion<EntidadPublica[]>('/api/entidades/activas'),
  miEntidad: () => peticion<Entidad>('/api/entidades/mi'),
  listar: () => peticion<Entidad[]>('/api/entidades'),
  crear: (datos: EntidadInput) => peticion<Entidad>('/api/entidades', 'POST', datos),
  obtener: (entidadId: string) => peticion<Entidad>(`/api/entidades/${id(entidadId)}`),
  actualizar: (entidadId: string, datos: Partial<EntidadInput>) =>
    peticion<Entidad>(`/api/entidades/${id(entidadId)}`, 'PATCH', datos),
  suspender: (entidadId: string) => peticion<Entidad>(`/api/entidades/${id(entidadId)}/suspender`, 'POST'),
  reactivar: (entidadId: string) => peticion<Entidad>(`/api/entidades/${id(entidadId)}/reactivar`, 'POST'),
  gestores: (entidadId: string) => peticion<Usuario[]>(`/api/entidades/${id(entidadId)}/gestores`),
  asignarGestor: (entidadId: string, usuarioId: string) =>
    peticion<Usuario>(`/api/entidades/${id(entidadId)}/gestores`, 'POST', { usuario_id: usuarioId }),
  revocarGestor: (entidadId: string, usuarioId: string) =>
    peticion<Usuario>(`/api/entidades/${id(entidadId)}/gestores/${id(usuarioId)}`, 'DELETE'),
  clientes: (entidadId: string) => peticion<Usuario[]>(`/api/entidades/${id(entidadId)}/clientes`),
  asignarCliente: (entidadId: string, usuarioId: string) =>
    peticion<Usuario>(`/api/entidades/${id(entidadId)}/clientes`, 'POST', { usuario_id: usuarioId }),
  revocarCliente: (entidadId: string, usuarioId: string) =>
    peticion<void>(`/api/entidades/${id(entidadId)}/clientes/${id(usuarioId)}`, 'DELETE'),
};
