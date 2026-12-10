import type { NextFunction, Request, Response } from 'express';
import { entidadActiva, estadoAcceso } from '../entidades/membresias.repository.js';
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from '../http/errores.js';
import type { Rol } from '../types/entities.js';
import { verificarToken } from './jwt.service.js';

export interface AuthContext {
  usuarioId: string;
  email: string;
  rol: Rol;
  /**
   * Entidad vinculada al usuario: la entidad del GESTOR (viene del JWT) o la
   * entidad activa elegida por el CLIENTE (cabecera `X-Entidad-Id`).
   * Es `null` para SUPERADMIN (acceso global).
   */
  entidadId: string | null;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

/** Formato de un UUID (cualquier versión). */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Código que recibe el frontend cuando la entidad está suspendida. */
export const ENTIDAD_SUSPENDIDA = 'ENTIDAD_SUSPENDIDA';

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
      entidadId: payload.entidadId,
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

/**
 * Aislamiento multi-tenant: resuelve la entidad sobre la que puede operar el
 * usuario y la deja disponible en `req.auth.entidadId`.
 *
 * - `SUPERADMIN`: acceso global (entidadId queda null y se decide por parámetro).
 * - `GESTOR`: obligatoriamente scoped a su `entidad_id` (del JWT).
 * - `CLIENTE`: debe enviar su entidad activa en la cabecera `X-Entidad-Id` y,
 *   además, estar vinculado a esa entidad (membresía `usuarios_entidades`).
 *
 * En ambos casos la entidad debe estar activa: si el SUPERADMIN la suspende,
 * sus gestores y clientes dejan de poder operar (403 `ENTIDAD_SUSPENDIDA`)
 * hasta que se reactive.
 */
export function requireTenantAccess() {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = req.auth;
      if (!auth) {
        next(new UnauthorizedError('No autenticado'));
        return;
      }

      if (auth.rol === 'SUPERADMIN') {
        next();
        return;
      }

      if (auth.rol === 'GESTOR') {
        if (!auth.entidadId) {
          next(new ForbiddenError('El gestor no tiene una entidad asignada'));
          return;
        }
        if (!(await entidadActiva(auth.entidadId))) {
          next(
            new ForbiddenError(
              'Tu entidad está suspendida: no puedes operar hasta que el administrador la reactive',
              ENTIDAD_SUSPENDIDA,
            ),
          );
          return;
        }
        next();
        return;
      }

      // CLIENTE: la entidad activa llega en la cabecera `X-Entidad-Id` y debe
      // ser una de las entidades a las que el usuario está vinculado.
      const cabecera = req.header('X-Entidad-Id');
      if (!cabecera) {
        next(new BadRequestError('Falta la cabecera X-Entidad-Id con la entidad activa'));
        return;
      }
      if (!UUID.test(cabecera)) {
        next(new BadRequestError('La cabecera X-Entidad-Id no es un identificador válido'));
        return;
      }
      const acceso = await estadoAcceso(auth.usuarioId, cabecera);
      if (!acceso.miembro) {
        next(new ForbiddenError('No tienes acceso a esta entidad'));
        return;
      }
      if (!acceso.activa) {
        next(
          new ForbiddenError(
            'Este centro está suspendido temporalmente. Elige otro o vuelve más tarde.',
            ENTIDAD_SUSPENDIDA,
          ),
        );
        return;
      }
      auth.entidadId = cabecera;
      next();
    } catch (error) {
      next(error);
    }
  };
}
