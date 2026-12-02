import bcrypt from 'bcryptjs';
import { firmarToken } from '../../src/auth/jwt.service.js';
import * as usuariosRepo from '../../src/auth/usuarios.repository.js';
import type { Rol } from '../../src/types/entities.js';

let contador = 0;

/** Genera un token JWT de sesión para un usuario (rol + id arbitrarios). */
export function tokenPara(usuarioId: string, rol: Rol): string {
  return firmarToken({ sub: usuarioId, email: `${rol.toLowerCase()}@test.com`, rol });
}

/** Crea un usuario real en la base de test y devuelve sus credenciales. */
export async function crearUsuario(rol: Rol): Promise<{ id: string; email: string }> {
  contador += 1;
  const email = `${rol.toLowerCase()}-${contador}-${Math.random()
    .toString(36)
    .slice(2, 8)}@test.com`;
  const usuario = await usuariosRepo.crear({
    nombre: `Usuario ${rol}`,
    email,
    passwordHash: await bcrypt.hash('Password123!', 4),
    googleId: null,
    rol,
  });
  return { id: usuario.id, email };
}
