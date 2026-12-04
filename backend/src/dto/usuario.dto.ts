import { z } from 'zod';
import type { UsuarioEntity } from '../types/entities.js';

// El rol NO se acepta en el registro: siempre se asigna 'CLIENTE' en el servicio.
// Los campos desconocidos (p. ej. `rol`) son eliminados por Zod (modo strip).
export const registroSchema = z.object({
  nombre: z.string().trim().min(1).max(200),
  email: z.email().trim(),
  password: z.string().min(8).max(200),
});

export type RegistroDTO = z.infer<typeof registroSchema>;

export const loginSchema = z.object({
  email: z.email().trim(),
  password: z.string().min(1),
});

export type LoginDTO = z.infer<typeof loginSchema>;

export const googleLoginSchema = z.object({
  idToken: z.string().min(1),
});

export type GoogleLoginDTO = z.infer<typeof googleLoginSchema>;

/** Usuario sin campos sensibles (hash de contraseña ni google_id). */
export type UsuarioPublicoDTO = Pick<
  UsuarioEntity,
  'id' | 'nombre' | 'email' | 'rol' | 'entidad_id' | 'creado_en'
>;

export interface AuthResponseDTO {
  token: string;
  usuario: UsuarioPublicoDTO;
}

export function aUsuarioPublico(usuario: UsuarioEntity): UsuarioPublicoDTO {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    entidad_id: usuario.entidad_id,
    creado_en: usuario.creado_en,
  };
}
