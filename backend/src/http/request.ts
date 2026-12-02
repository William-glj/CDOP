import type { Request } from 'express';

/**
 * Extrae un parámetro de ruta como `string`. En Express 5 los parámetros
 * pueden tiparse como `string | string[]`; este helper devuelve siempre un único
 * valor.
 */
export function param(req: Request, nombre: string): string {
  const valor = req.params[nombre];
  if (Array.isArray(valor)) {
    return valor[0] ?? '';
  }
  return valor ?? '';
}
