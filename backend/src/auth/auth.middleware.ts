import type { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../http/errores.js';
import type { Rol } from '../types/entities.js';
import { verificarToken } from './jwt.service.js';

declare global {
  namespace Express {
    interface Request {
      auth?: {
        usuarioId: string;
        email: string;
        rol: 'ALUMNO' | 'CONSERJERIA';
      };
    }
  }
}

/** Verifica el token JWT de la cabecera `Authorization: Bearer <token>`. */
export function autenticar(req: Request, _res: Response, next: NextFunction): void {
  const cabecera = req.headers.authorization;
  if (!cabecera || !cabecera.startsWith('Bearer ')) {
    next(new UnauthorizedError('Token no proporcionado'));
    return;
  }

  const token = cabecera.slice('Bearer '.length).trim();
  try {
    const payload = verificarToken(token);
    req.auth = {
      usuarioId: payload.sub,
      email: payload.email,
      rol: payload.rol,
    };
    next();
  } catch {
    next(new UnauthorizedError('Token inválido o expirado'));
  }
}

/** Guardia de rol: solo permite el paso a los roles indicados. */
export function requireRole(...roles: Rol[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const auth = req.auth;
    if (!auth) {
      next(new UnauthorizedError('No autenticado'));
      return;
    }
    if (!roles.includes(auth.rol)) {
      next(new ForbiddenError('No tienes permiso para realizar esta acción'));
      return;
    }
    next();
  };
}
