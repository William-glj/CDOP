// Páginas del sistema: 403, 404 y error de carga.
import { ApiError } from '../core/apiClient';
import { rutaInicio } from '../core/router';
import { rolActual } from '../core/state';
import { claseBoton, h, mensajeDeError } from './ui';

function paginaSistema(codigo: string, titulo: string, mensaje: string, testid: string): HTMLElement {
  return h(
    'section',
    { class: 'mx-auto max-w-lg py-16 text-center', 'data-testid': testid },
    h('p', { class: 'text-sm font-semibold text-indigo-600' }, codigo),
    h('h1', { class: 'mt-2 text-3xl font-bold tracking-tight text-slate-900' }, titulo),
    h('p', { class: 'mt-4 text-slate-600' }, mensaje),
    h('a', { href: rutaInicio(rolActual()), class: `${claseBoton('primario')} mt-8` }, 'Volver al inicio'),
  );
}

export function vista403(): HTMLElement {
  return paginaSistema('403', 'Acceso denegado', 'Tu rol no tiene permiso para ver esta sección.', 'pagina-403');
}

export function vista404(): HTMLElement {
  return paginaSistema('404', 'Página no encontrada', 'La dirección que buscas no existe.', 'pagina-404');
}

export function vistaError(error: unknown): HTMLElement {
  if (error instanceof ApiError && error.status === 403) return vista403();
  if (error instanceof ApiError && error.status === 404) {
    return paginaSistema('404', 'No encontrado', mensajeDeError(error), 'pagina-404');
  }
  return paginaSistema('Error', 'No se pudo cargar la página', mensajeDeError(error), 'pagina-error');
}
