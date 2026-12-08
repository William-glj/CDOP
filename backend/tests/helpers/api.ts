import bcrypt from 'bcryptjs';
import { firmarToken } from '../../src/auth/jwt.service.js';
import * as usuariosRepo from '../../src/auth/usuarios.repository.js';
import * as membresiasRepo from '../../src/entidades/membresias.repository.js';
import type { Rol } from '../../src/types/entities.js';
import { crearEntidadConZona } from './testDb.js';

let contador = 0;

/** Genera un token JWT de sesión para un usuario (rol + id + entidad). */
export function tokenPara(
  usuarioId: string,
  rol: Rol,
  entidadId: string | null = null,
): string {
  return firmarToken({
    sub: usuarioId,
    email: `${rol.toLowerCase()}@test.com`,
    rol,
    entidadId,
  });
}

/** Crea un usuario real en la base de test y devuelve sus credenciales. */
export async function crearUsuario(
  rol: Rol,
  entidadId: string | null = null,
): Promise<{ id: string; email: string }> {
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
    entidadId,
  });
  return { id: usuario.id, email };
}

export interface ContextoApi {
  entidadId: string;
  zonaId: string;
  clienteId: string;
  tokenCliente: string;
  tokenGestor: string;
}

/** Prepara una entidad con zona, un gestor y un cliente (para tests de API). */
export async function crearContextoApi(): Promise<ContextoApi> {
  const { entidadId, zonaId } = await crearEntidadConZona();
  const cliente = await crearUsuario('CLIENTE');
  const gestor = await crearUsuario('GESTOR', entidadId);
  // El cliente debe estar vinculado a la entidad (membresía N:M) para poder operar.
  await membresiasRepo.asignar(cliente.id, entidadId);
  return {
    entidadId,
    zonaId,
    clienteId: cliente.id,
    tokenCliente: tokenPara(cliente.id, 'CLIENTE'),
    tokenGestor: tokenPara(gestor.id, 'GESTOR', entidadId),
  };
}
