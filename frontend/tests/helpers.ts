import type { AuthResponse, Rol } from '../src/types/entities';

function base64url(texto: string): string {
  return btoa(texto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** JWT de prueba (firma falsa: el frontend nunca verifica la firma). */
export function crearToken(payload: Record<string, unknown>): string {
  return `${base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${base64url(JSON.stringify(payload))}.firma`;
}

export function respuestaAuth(rol: Rol = 'CLIENTE', expiraEnSegundos = 3600): AuthResponse {
  const exp = Math.floor(Date.now() / 1000) + expiraEnSegundos;
  return {
    token: crearToken({ sub: 'u1', email: 'a@demo.edu', rol, exp }),
    usuario: { id: 'u1', nombre: 'Ana', email: 'a@demo.edu', rol, entidad_id: null, creado_en: '2026-12-01T10:00:00.000Z' },
  };
}

export function respuestaJson(cuerpo: unknown, status = 200): Response {
  return new Response(cuerpo === null ? null : JSON.stringify(cuerpo), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** Espera a que se resuelvan las promesas pendientes (renders asíncronos). */
export async function esperar(): Promise<void> {
  for (let i = 0; i < 5; i += 1) {
    await new Promise((resolver) => setTimeout(resolver, 0));
  }
}
