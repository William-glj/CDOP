// Cliente HTTP para el recurso `entidades`.
import { id, peticion } from '../core/apiClient';
import type { Entidad, EntidadInput, EntidadPublica, Invitacion, Usuario } from '../types/entities';

export const entidadesService = {
  activas: () => peticion<EntidadPublica[]>('/api/entidades/activas'),
  miEntidad: () => peticion<Entidad>('/api/entidades/mi'),
  /** CLIENTE: se une a un centro con su código de invitación. */
  unirse: (codigo: string) => peticion<EntidadPublica>('/api/entidades/unirse', 'POST', { codigo }),
  /** GESTOR: código de invitación de su entidad. */
  miInvitacion: () => peticion<Invitacion>('/api/entidades/mi/invitacion'),
  /** SUPERADMIN: código de invitación de cualquier entidad. */
  invitacion: (entidadId: string) => peticion<Invitacion>(`/api/entidades/${id(entidadId)}/invitacion`),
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
