import { OAuth2Client } from 'google-auth-library';
import type { TokenPayload } from 'google-auth-library';
import { config } from '../config.js';
import { UnauthorizedError } from '../http/errores.js';

export interface GoogleIdentidad {
  googleId: string;
  email: string;
  nombre: string;
}

const cliente = new OAuth2Client();

/**
 * Verifica un `idToken` de Google contra los servidores de Google.
 * Si `GOOGLE_CLIENT_ID` está configurado, valida también el `audience`.
 */
export async function verificarGoogleIdToken(
  idToken: string,
): Promise<GoogleIdentidad> {
  let payload: TokenPayload | undefined;
  try {
    const ticket = await cliente.verifyIdToken({
      idToken,
      ...(config.googleClientId ? { audience: config.googleClientId } : {}),
    });
    payload = ticket.getPayload();
  } catch {
    throw new UnauthorizedError('Token de Google inválido o expirado');
  }

  if (!payload || typeof payload.sub !== 'string' || typeof payload.email !== 'string') {
    throw new UnauthorizedError('Token de Google inválido');
  }

  return {
    googleId: payload.sub,
    email: payload.email,
    nombre: payload.name ?? payload.email.split('@')[0] ?? 'Usuario',
  };
}
