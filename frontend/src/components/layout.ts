// Estructura de la aplicación:
//  - Con sesión: franja azul marino (servicio y usuario) y cabecera blanca con el
//    sello del centro y la navegación en pestañas subrayadas. Pie con aviso de privacidad.
//  - Invitado: misma cabecera con Entrar / Crear cuenta.
//  - Login y registro: pantalla completa.
import { obtenerEntidadActiva, obtenerSesion } from '../core/state';
import type { Sesion } from '../core/state';
import type { Rol } from '../types/entities';
import { icono } from './iconos';
import { enlacesPara, esActivo } from './navbar';
import { claseBoton, h } from './ui';

export type ModoLayout = 'app' | 'auth' | 'invitado';

const RUTAS_AUTH = new Set(['/login', '/registro']);

export function modoPara(pathname: string, haySesion: boolean): ModoLayout {
  if (RUTAS_AUTH.has(pathname)) return 'auth';
  return haySesion ? 'app' : 'invitado';
}

function textoRol(rol: Rol): string {
  if (rol === 'SUPERADMIN') return 'Superadmin';
  if (rol === 'GESTOR') return 'Gestor/a';
  return 'Cliente';
}

/** Sello del centro + nombre en serif. `claro` lo adapta a fondos azul marino. */
export function logo(claro = false): HTMLAnchorElement {
  return h(
    'a',
    { href: '/', class: 'group flex shrink-0 items-center gap-3', 'aria-label': 'Conserjería Digital, inicio' },
    h(
      'span',
      {
        class:
          'grid h-10 w-10 place-items-center rounded-md ring-1 ring-offset-2 ' +
          (claro ? 'bg-white text-marca-700 ring-amber-400 ring-offset-marca-800' : 'bg-marca-600 text-white ring-amber-500/70 ring-offset-white'),
      },
      icono('etiqueta', 'h-5 w-5'),
    ),
    h(
      'span',
      { class: 'leading-none' },
      h('span', { class: `block font-display text-xl font-semibold tracking-tight ${claro ? 'text-white' : 'text-marca-800'}` }, 'Conserjería Digital'),
      h(
        'span',
        { class: `mt-1 hidden text-[10px] font-bold uppercase tracking-[0.18em] min-[380px]:block ${claro ? 'text-amber-300' : 'text-amber-800'}` },
        'Objetos perdidos y encontrados',
      ),
    ),
  );
}

export function crearLayout(opciones: { alCerrarSesion: () => void }): {
  elemento: HTMLElement;
  contenido: HTMLElement;
  actualizar: (pathname: string) => void;
} {
  let rutaAnterior: string | null = null;

  const contenido = h('main', { id: 'contenido', tabindex: '-1', class: 'outline-none' });
  // Primer elemento enfocable: permite al teclado saltarse la navegación.
  const saltar = h(
    'a',
    {
      href: '#contenido',
      class:
        'sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md ' +
        'focus:bg-marca-900 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white',
      onclick: (evento: Event) => {
        evento.preventDefault();
        contenido.focus();
      },
    },
    'Saltar al contenido',
  );
  const cabecera = h('header');
  const pie = h('footer');
  const elemento = h('div', { class: 'flex min-h-screen flex-col' }, saltar, h('div', { id: 'barra-carga', 'aria-hidden': 'true' }), cabecera, contenido, pie);

  /** Franja superior azul marino: identifica el servicio y la sesión. */
  function franja(derecha: Node | null): HTMLElement {
    return h(
      'div',
      { class: 'bg-marca-800 text-marca-100' },
      h(
        'div',
        { class: 'mx-auto flex min-h-10 max-w-6xl items-center justify-between gap-4 px-4 text-xs sm:px-6' },
        h('p', { class: 'truncate font-semibold tracking-wide' }, 'Conserjería Digital · Servicio de objetos perdidos'),
        derecha,
      ),
    );
  }

  /** Un único <nav>: pestañas subrayadas bajo la cabecera (en móvil ocupan todo el ancho). */
  function navegacion(sesion: Sesion, pathname: string): HTMLElement {
    const enlaces = enlacesPara(sesion.usuario.rol).map(({ texto, corto, href, icono: nombreIcono }) => {
      const activo = esActivo(href, pathname);
      return h(
        'a',
        {
          href,
          'aria-current': activo ? 'page' : null,
          class:
            '-mb-px flex min-h-12 flex-1 items-center justify-center gap-2 border-b-[3px] px-2 text-sm font-semibold transition-colors sm:flex-none sm:px-1 ' +
            (activo ? 'border-amber-600 text-marca-800' : 'border-transparent text-slate-600 hover:border-marca-200 hover:text-marca-800'),
        },
        icono(nombreIcono, `hidden h-4 w-4 sm:block ${activo ? 'text-amber-700' : 'text-marca-400'}`),
        // Solo una de las dos etiquetas es visible (y por tanto forma el nombre accesible).
        h('span', { class: 'sm:hidden' }, corto),
        h('span', { class: 'hidden sm:inline' }, texto),
      );
    });
    return h('nav', { 'aria-label': 'Principal', class: 'flex gap-2 sm:gap-8' }, enlaces);
  }

  function usuario(sesion: Sesion): HTMLElement {
    const { nombre, rol } = sesion.usuario;
    const entidad = obtenerEntidadActiva();
    const detalle = rol === 'CLIENTE' && entidad ? `Cliente · ${entidad.nombre}` : textoRol(rol);
    return h(
      'div',
      { class: 'flex shrink-0 items-center gap-3' },
      h(
        'p',
        { class: 'hidden items-center gap-2 sm:flex' },
        h('span', { class: 'max-w-48 truncate font-semibold text-white', 'data-testid': 'usuario-nombre', title: nombre }, nombre),
        h('span', { class: 'rounded-sm bg-white/10 px-1.5 py-px text-[10px] font-bold uppercase tracking-wider text-amber-300' }, detalle),
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 font-semibold text-white underline-offset-4 transition hover:underline',
          'data-testid': 'cerrar-sesion',
          onclick: opciones.alCerrarSesion,
        },
        icono('salir', 'h-4 w-4'),
        'Cerrar sesión',
      ),
    );
  }

  function piePagina(): HTMLElement {
    return h(
      'div',
      { class: 'mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:px-6' },
      h('p', {}, 'Conserjería Digital · Plataforma multi-entidad de objetos perdidos'),
      h('p', { class: 'inline-flex items-center gap-1.5' }, icono('candado', 'h-3.5 w-3.5'), 'Las notas de verificación nunca se muestran a los clientes'),
    );
  }

  const actualizar = (pathname: string): void => {
    const sesion = obtenerSesion();
    const modo = modoPara(pathname, sesion !== null);
    elemento.dataset.modo = modo;
    // Al cambiar de página, el foco va al contenido para que el lector de pantalla lo anuncie.
    if (rutaAnterior !== null && rutaAnterior !== pathname) contenido.focus({ preventScroll: true });
    rutaAnterior = pathname;

    if (modo === 'auth') {
      cabecera.className = 'hidden';
      cabecera.replaceChildren();
      pie.className = 'hidden';
      pie.replaceChildren();
      contenido.className = 'flex-1 outline-none';
      return;
    }

    cabecera.className = 'border-b border-linea bg-white';
    pie.className = 'mt-auto border-t border-linea';
    pie.replaceChildren(piePagina());
    contenido.className = 'mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 outline-none sm:px-6 sm:pt-10';

    if (modo === 'app' && sesion) {
      cabecera.replaceChildren(
        franja(usuario(sesion)),
        h(
          'div',
          { class: 'mx-auto flex max-w-6xl flex-col px-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6' },
          h('div', { class: 'py-4' }, logo()),
          navegacion(sesion, pathname),
        ),
      );
    } else {
      cabecera.replaceChildren(
        franja(null),
        h(
          'div',
          { class: 'mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6' },
          logo(),
          h(
            'nav',
            { class: 'flex items-center gap-2', 'aria-label': 'Principal' },
            enlacesPara(null).map(({ texto, href }, i) => h('a', { href, class: claseBoton(i === 0 ? 'claro' : 'primario', true) }, texto)),
          ),
        ),
      );
    }
  };

  return { elemento, contenido, actualizar };
}
