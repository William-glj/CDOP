// Estado de sesión del usuario (token JWT + datos públicos) persistido en localStorage.
import type { AuthResponse, Rol, Usuario } from '../types/entities';

export const CLAVE_SESION = 'cdop.sesion';

export interface Sesion {
  token: string;
  usuario: Usuario;
}

type Oyente = (sesion: Sesion | null) => void;

const oyentes = new Set<Oyente>();

function esRol(valor: unknown): valor is Rol {
  return valor === 'ALUMNO' || valor === 'CONSERJERIA';
}

function esSesion(valor: unknown): valor is Sesion {
  if (typeof valor !== 'object' || valor === null) return false;
  const { token, usuario } = valor as Record<string, unknown>;
  if (typeof token !== 'string' || typeof usuario !== 'object' || usuario === null) {
    return false;
  }
  const u = usuario as Record<string, unknown>;
  return typeof u.id === 'string' && typeof u.nombre === 'string' && esRol(u.rol);
}

/** Decodifica el payload (parte central) de un JWT sin verificar la firma. */
export function decodificarPayload(token: string): Record<string, unknown> | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const relleno = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = decodeURIComponent(
      Array.from(atob(relleno), (c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
    );
    const payload: unknown = JSON.parse(json);
    return typeof payload === 'object' && payload !== null
      ? (payload as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/**
 * Indica si el token ha caducado (o es ilegible). La validación real la hace
 * siempre el backend; esto solo evita mostrar como "logueado" a quien ya no lo está.
 */
export function tokenExpirado(token: string, ahora: number = Date.now()): boolean {
  const payload = decodificarPayload(token);
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 <= ahora;
}

function notificar(sesion: Sesion | null): void {
  for (const oyente of oyentes) oyente(sesion);
}

export function obtenerSesion(): Sesion | null {
  const guardada = localStorage.getItem(CLAVE_SESION);
  if (!guardada) return null;
  try {
    const datos: unknown = JSON.parse(guardada);
    if (esSesion(datos) && !tokenExpirado(datos.token)) {
      return datos;
    }
  } catch {
    // JSON corrupto: se descarta más abajo.
  }
  localStorage.removeItem(CLAVE_SESION);
  return null;
}

export function guardarSesion(respuesta: AuthResponse): void {
  const sesion: Sesion = { token: respuesta.token, usuario: respuesta.usuario };
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  notificar(sesion);
}

export function cerrarSesion(): void {
  localStorage.removeItem(CLAVE_SESION);
  notificar(null);
}

export function rolActual(): Rol | null {
  return obtenerSesion()?.usuario.rol ?? null;
}

/** Se suscribe a cambios de sesión. Devuelve la función para desuscribirse. */
export function suscribirse(oyente: Oyente): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
