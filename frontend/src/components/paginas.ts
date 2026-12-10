// Páginas del sistema: 403, 404 y error de carga.
import { ApiError, ENTIDAD_SUSPENDIDA } from '../core/apiClient';
import { rutaInicio } from '../core/router';
import { rolActual } from '../core/state';
import { icono } from './iconos';
import type { NombreIcono } from './iconos';
import { claseBoton, h, mensajeDeError } from './ui';

function paginaSistema(codigo: string, titulo: string, mensaje: string, testid: string, nombreIcono: NombreIcono): HTMLElement {
  return h(
    'section',
    { class: 'cristal mx-auto max-w-xl animate-entrar rounded-[28px] px-6 py-12 text-center sm:px-10', 'data-testid': testid },
    h('p', { class: 'bg-linear-135 from-[#ff7eb3] to-marca-500 bg-clip-text text-7xl font-extrabold leading-none tracking-tight text-transparent' }, codigo),
    h(
      'p',
      { class: 'mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-marca-600' },
      icono(nombreIcono, 'h-4 w-4'),
      'Conserjería Digital',
    ),
    h('h1', { class: 'mt-2 text-3xl font-extrabold sm:text-4xl' }, titulo),
    h('p', { class: 'mt-3 font-medium text-suave' }, mensaje),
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
  if (error instanceof ApiError && error.codigo === ENTIDAD_SUSPENDIDA) {
    return paginaSistema('En pausa', 'Entidad suspendida', mensajeDeError(error), 'pagina-suspendida', 'candado');
  }
  if (error instanceof ApiError && error.status === 403) return vista403();
  if (error instanceof ApiError && error.status === 404) {
    return paginaSistema('404', 'No encontrado', mensajeDeError(error), 'pagina-404', 'buscar');
  }
  return paginaSistema('Error', 'No se pudo cargar la página', mensajeDeError(error), 'pagina-error', 'alerta');
}
