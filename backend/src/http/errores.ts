import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

/** Código que recibe el frontend cuando la entidad está suspendida. */
export const ENTIDAD_SUSPENDIDA = 'ENTIDAD_SUSPENDIDA';

/** Error con código de estado HTTP asociado. */
export class HttpError extends Error {
  readonly status: number;
  /**
   * Código estable y opcional para que el frontend distinga casos concretos
   * sin depender del texto del mensaje (p. ej. `ENTIDAD_SUSPENDIDA`).
   */
  readonly codigo: string | undefined;

  constructor(status: number, message: string, codigo?: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.codigo = codigo;
  }
}

export class BadRequestError extends HttpError {
  constructor(message = 'Solicitud inválida') {
    super(400, message);
  }
}

export class UnauthorizedError extends HttpError {
  constructor(message = 'No autenticado') {
    super(401, message);
  }
}

export class ForbiddenError extends HttpError {
  constructor(message = 'No autorizado', codigo?: string) {
    super(403, message, codigo);
  }
}

export class NotFoundError extends HttpError {
  constructor(message = 'Recurso no encontrado') {
    super(404, message);
  }
}

export class ConflictError extends HttpError {
  constructor(message = 'Conflicto') {
    super(409, message);
  }
}

/**
 * Errores de PostgreSQL provocados por los datos de la petición (no por un fallo
 * del servidor) y cómo se traducen a HTTP. Sin esto, un identificador mal
 * formado en la URL (`/api/hallazgos/admin/hola`) acababa en un 500.
 */
const ERRORES_POSTGRES: Record<string, { status: number; mensaje: string }> = {
  '22P02': { status: 400, mensaje: 'Algún identificador o valor no tiene un formato válido' },
  '23514': { status: 400, mensaje: 'Los datos no cumplen las reglas de validación' },
  '23503': { status: 409, mensaje: 'La operación afecta a datos relacionados que no lo permiten' },
  '23505': { status: 409, mensaje: 'Ya existe un registro con esos datos' },
};

function errorDePostgres(error: unknown): { status: number; mensaje: string } | null {
  if (typeof error !== 'object' || error === null) return null;
  const { code, severity } = error as { code?: unknown; severity?: unknown };
  // `severity` solo existe en los errores que devuelve el servidor PostgreSQL.
  if (typeof code !== 'string' || typeof severity !== 'string') return null;
  return ERRORES_POSTGRES[code] ?? null;
}

function esErrorDeCuerpo(error: unknown): error is { status: 400 | 413; type: string } {
  if (typeof error !== 'object' || error === null) return false;
  const { status, type } = error as { status?: unknown; type?: unknown };
  return (status === 400 || status === 413) && typeof type === 'string' && type.startsWith('entity.');
}

/** Middleware final de manejo centralizado de errores. */
export function manejadorErrores(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof HttpError) {
    res
      .status(error.status)
      .json(error.codigo ? { error: error.message, codigo: error.codigo } : { error: error.message });
    return;
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Datos de entrada inválidos',
      detalle: error.issues.map((issue) => ({
        campo: issue.path.join('.'),
        mensaje: issue.message,
      })),
    });
    return;
  }

  // Errores del lector de JSON de Express: cuerpo demasiado grande o mal formado.
  if (esErrorDeCuerpo(error)) {
    res.status(error.status).json({
      error: error.status === 413 ? 'La petición es demasiado grande (¿imagen de más de 1 MB?)' : 'El cuerpo de la petición no es JSON válido',
    });
    return;
  }

  const dePostgres = errorDePostgres(error);
  if (dePostgres) {
    res.status(dePostgres.status).json({ error: dePostgres.mensaje });
    return;
  }

  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
}
