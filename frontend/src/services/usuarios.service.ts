// Cliente HTTP para el recurso `usuarios` (solo SUPERADMIN).
import { peticion } from '../core/apiClient';
import type { Usuario } from '../types/entities';

export const usuariosService = {
  listar: () => peticion<Usuario[]>('/api/usuarios'),
};
