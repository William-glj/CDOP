// Páginas del sistema: 403, 404 y error de carga.
import { ApiError } from '../core/apiClient';
import { rutaInicio } from '../core/router';
import { rolActual } from '../core/state';
import { icono } from './iconos';
import type { NombreIcono } from './iconos';
import { claseBoton, h, mensajeDeError } from './ui';

function paginaSistema(codigo: string, titulo: string, mensaje: string, testid: string, nombreIcono: NombreIcono): HTMLElement {
  return h(
    'section',
    { class: 'mx-auto max-w-xl animate-entrar rounded-lg border border-linea border-t-4 border-t-marca-700 bg-white px-6 py-12 text-center sm:px-10', 'data-testid': testid },
    h('p', { class: 'font-display text-7xl font-semibold leading-none text-marca-200' }, codigo),
    h(
      'p',
      { class: 'mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-amber-800' },
      icono(nombreIcono, 'h-4 w-4'),
      'Conserjería Digital',
    ),
    h('h1', { class: 'mt-3 text-3xl font-semibold text-marca-800 sm:text-4xl' }, titulo),
    h('p', { class: 'mt-3 text-slate-600' }, mensaje),
    h('a', { href: rutaInicio(rolActual()), class: `${claseBoton('primario')} mt-8` }, icono('atras', 'h-4 w-4'), 'Volver al inicio'),
  );
}

export function vista403(): HTMLElement {
  return paginaSistema('403', 'Acceso denegado', 'Tu rol no tiene permiso para ver esta sección.', 'pagina-403', 'candado');
}

export function vista404(): HTMLElement {
  return paginaSistema('404', 'Esto también se ha perdido', 'La página que buscas no existe o se ha movido.', 'pagina-404', 'buscar');
}

export function vistaError(error: unknown): HTMLElement {
  if (error instanceof ApiError && error.status === 403) return vista403();
  if (error instanceof ApiError && error.status === 404) {
    return paginaSistema('404', 'No encontrado', mensajeDeError(error), 'pagina-404', 'buscar');
  }
  return paginaSistema('Error', 'No se pudo cargar la página', mensajeDeError(error), 'pagina-error', 'alerta');
}
