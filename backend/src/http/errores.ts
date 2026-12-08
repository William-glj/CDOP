import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';

/** Error con código de estado HTTP asociado. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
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
  constructor(message = 'No autorizado') {
    super(403, message);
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
    res.status(error.status).json({ error: error.message });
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

  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
}
