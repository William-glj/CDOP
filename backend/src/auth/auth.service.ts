import bcrypt from 'bcryptjs';
import type {
  AuthResponseDTO,
  LoginDTO,
  RegistroDTO,
} from '../dto/usuario.dto.js';
import { aUsuarioPublico } from '../dto/usuario.dto.js';
import { ConflictError, UnauthorizedError } from '../http/errores.js';
import type { UsuarioEntity } from '../types/entities.js';
import { verificarGoogleIdToken } from './googleAuth.service.js';
import { firmarToken } from './jwt.service.js';
import {
  crear,
  findByEmail,
  findByGoogleId,
  vincularGoogleId,
} from './usuarios.repository.js';

function emitirRespuesta(usuario: UsuarioEntity): AuthResponseDTO {
  return {
    token: firmarToken({
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
      entidadId: usuario.entidad_id,
    }),
    usuario: aUsuarioPublico(usuario),
  };
}

export async function registrar(input: RegistroDTO): Promise<AuthResponseDTO> {
  const existente = await findByEmail(input.email);
  if (existente) {
    throw new ConflictError('Ya existe un usuario con ese email');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  // El rol siempre es CLIENTE: gestores y superadmin se crean vía seed/consola.
  const usuario = await crear({
    nombre: input.nombre,
    email: input.email,
    passwordHash,
    googleId: null,
    rol: 'CLIENTE',
    entidadId: null,
  });

  return emitirRespuesta(usuario);
}

export async function login(input: LoginDTO): Promise<AuthResponseDTO> {
  const usuario = await findByEmail(input.email);
  if (!usuario || usuario.password_hash === null) {
    throw new UnauthorizedError('Credenciales inválidas');
  }

  const coincide = await bcrypt.compare(input.password, usuario.password_hash);
  if (!coincide) {
    throw new UnauthorizedError('Credenciales inválidas');
  }

  return emitirRespuesta(usuario);
}

export async function loginConGoogle(idToken: string): Promise<AuthResponseDTO> {
  const identidad = await verificarGoogleIdToken(idToken);

  const porGoogle = await findByGoogleId(identidad.googleId);
  if (porGoogle) {
    return emitirRespuesta(porGoogle);
  }

  const porEmail = await findByEmail(identidad.email);
  if (porEmail) {
    const vinculado = await vincularGoogleId(porEmail.id, identidad.googleId);
    return emitirRespuesta(vinculado ?? porEmail);
  }

  const nuevo = await crear({
    nombre: identidad.nombre,
    email: identidad.email,
    passwordHash: null,
    googleId: identidad.googleId,
    rol: 'CLIENTE',
    entidadId: null,
  });

  return emitirRespuesta(nuevo);
}
