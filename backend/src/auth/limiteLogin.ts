import type { Request } from 'express';
import { rateLimit } from 'express-rate-limit';

const QUINCE_MINUTOS = 15 * 60 * 1000;

/** Intentos fallidos permitidos por IP + email en cada ventana de 15 minutos. */
export const MAX_INTENTOS_LOGIN = 10;

function emailDelCuerpo(req: Request): string {
  const cuerpo: unknown = req.body;
  if (typeof cuerpo !== 'object' || cuerpo === null) return '';
  const { email } = cuerpo as { email?: unknown };
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

/**
 * Freno a la fuerza bruta en el login: como máximo {@link MAX_INTENTOS_LOGIN}
 * intentos fallidos cada 15 minutos por combinación de IP y email. Los inicios
 * de sesión correctos no cuentan, así que un usuario legítimo nunca lo nota.
 * Al superarlo se responde 429 con un mensaje claro y la cabecera `Retry-After`.
 */
export const limiteLogin = rateLimit({
  windowMs: QUINCE_MINUTOS,
  limit: MAX_INTENTOS_LOGIN,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip ?? 'ip-desconocida'}|${emailDelCuerpo(req)}`,
  handler: (_req, res, _next, opciones) => {
    res.status(opciones.statusCode).json({
      error: 'Demasiados intentos fallidos. Espera unos minutos antes de volver a intentarlo.',
    });
  },
});
