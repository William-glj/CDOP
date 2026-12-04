// Estado de la sesión (token JWT + datos públicos) y de la entidad activa del
// CLIENTE, persistidos en localStorage.
import type { AuthResponse, Rol, Usuario } from '../types/entities';

export const CLAVE_SESION = 'cdop.sesion';
export const CLAVE_ENTIDAD = 'cdop.entidadActiva';

export interface Sesion {
  token: string;
  usuario: Usuario;
}

export interface EntidadActiva {
  id: string;
  nombre: string;
}

type Oyente = (sesion: Sesion | null) => void;

const oyentes = new Set<Oyente>();

function esRol(valor: unknown): valor is Rol {
  return valor === 'SUPERADMIN' || valor === 'GESTOR' || valor === 'CLIENTE';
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

/** Indica si el token ha caducado (o es ilegible). La validación real es del backend. */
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
  limpiarEntidadActiva();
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

// --- Entidad activa (solo CLIENTE) ---

function esEntidadActiva(valor: unknown): valor is EntidadActiva {
  if (typeof valor !== 'object' || valor === null) return false;
  const e = valor as Record<string, unknown>;
  return typeof e.id === 'string' && typeof e.nombre === 'string';
}

export function obtenerEntidadActiva(): EntidadActiva | null {
  const guardada = localStorage.getItem(CLAVE_ENTIDAD);
  if (!guardada) return null;
  try {
    const datos: unknown = JSON.parse(guardada);
    if (esEntidadActiva(datos)) return datos;
  } catch {
    // JSON corrupto: se descarta.
  }
  localStorage.removeItem(CLAVE_ENTIDAD);
  return null;
}

export function guardarEntidadActiva(entidad: EntidadActiva): void {
  localStorage.setItem(CLAVE_ENTIDAD, JSON.stringify(entidad));
}

export function limpiarEntidadActiva(): void {
  localStorage.removeItem(CLAVE_ENTIDAD);
}

export function hayEntidadActiva(): boolean {
  return obtenerEntidadActiva() !== null;
}
