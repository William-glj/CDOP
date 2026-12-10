import { createHmac } from 'node:crypto';
import { config } from '../config.js';

/**
 * Alfabeto Crockford base32: 32 símbolos sin I, L, O ni U, para que el código
 * se pueda dictar o copiar de un cartel sin confundir letras con números.
 */
const ALFABETO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LONGITUD = 8;

/**
 * Código de invitación de una entidad (8 caracteres). Se deriva con
 * HMAC-SHA256 de su id y su slug usando un secreto del servidor, así que:
 * - no hace falta guardarlo en la base de datos (ni migración);
 * - no se puede adivinar a partir del nombre o del slug;
 * - si el gestor cambia el slug, el código cambia y los carteles antiguos dejan
 *   de servir (forma sencilla de "regenerarlo").
 */
export function codigoInvitacion(entidad: { id: string; slug: string }): string {
  const resumen = createHmac('sha256', config.invitacionSecret)
    .update(`${entidad.id}:${entidad.slug}`)
    .digest();
  let codigo = '';
  // 256 es múltiplo de 32, así que el módulo no introduce sesgo.
  for (let i = 0; i < LONGITUD; i += 1) codigo += ALFABETO[resumen[i] % 32];
  return codigo;
}

/**
 * Normaliza lo que escribe el usuario: ignora espacios y guiones, pasa a
 * mayúsculas y corrige las confusiones típicas (O→0, I/L→1).
 */
export function normalizarCodigo(texto: string): string {
  return texto
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1');
}

/** Indica si un texto (ya normalizado) tiene la forma de un código válido. */
export function esCodigoValido(codigo: string): boolean {
  return codigo.length === LONGITUD && [...codigo].every((c) => ALFABETO.includes(c));
}

/** Formato legible para mostrarlo: `XXXX-XXXX`. */
export function formatearCodigo(codigo: string): string {
  return `${codigo.slice(0, 4)}-${codigo.slice(4)}`;
}
