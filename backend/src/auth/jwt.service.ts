import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { UnauthorizedError } from '../http/errores.js';
import type { Rol } from '../types/entities.js';

export interface TokenPayload {
  sub: string;
  email: string;
  rol: Rol;
  /** Entidad del GESTOR (o null). Para CLIENTE/SUPERADMIN siempre null. */
  entidadId: string | null;
}

const ROLES: readonly Rol[] = ['SUPERADMIN', 'GESTOR', 'CLIENTE'];

export function firmarToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

function esRol(valor: unknown): valor is Rol {
  return typeof valor === 'string' && (ROLES as readonly string[]).includes(valor);
}

export function verificarToken(token: string): TokenPayload {
  let decodificado: string | jwt.JwtPayload;
  try {
    decodificado = jwt.verify(token, config.jwtSecret);
  } catch {
    throw new UnauthorizedError('Token inválido o expirado');
  }

  if (typeof decodificado === 'string') {
    throw new UnauthorizedError('Token inválido');
  }

  const { sub, email, rol, entidadId } = decodificado;
  if (
    typeof sub !== 'string' ||
    typeof email !== 'string' ||
    !esRol(rol) ||
    (entidadId !== undefined && entidadId !== null && typeof entidadId !== 'string')
  ) {
    throw new UnauthorizedError('Token inválido');
  }

  return { sub, email, rol, entidadId: entidadId ?? null };
}
