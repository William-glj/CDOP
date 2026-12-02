import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { UnauthorizedError } from '../http/errores.js';
import type { Rol } from '../types/entities.js';

export interface TokenPayload {
  sub: string;
  email: string;
  rol: Rol;
}

export function firmarToken(payload: TokenPayload): string {
  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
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

  const { sub, email, rol } = decodificado;
  if (
    typeof sub !== 'string' ||
    typeof email !== 'string' ||
    (rol !== 'ALUMNO' && rol !== 'CONSERJERIA')
  ) {
    throw new UnauthorizedError('Token inválido');
  }

  return { sub, email, rol };
}
