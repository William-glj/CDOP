// Estructura de la aplicación (estilo Aurora):
//  - Con sesión: cabecera flotante de cristal con el logo, la navegación en
//    píldoras y el usuario con su avatar. En móvil la navegación pasa a una fila
//    propia bajo el logo.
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

/** Iniciales para el avatar: «Alumno Demo» → «AD». */
export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  const letras = partes.length > 1 ? partes[0][0] + partes[partes.length - 1][0] : (partes[0] ?? '?').slice(0, 2);
  return letras.toUpperCase();
}

/** Logo: cuadrado con degradado rosa→violeta y el nombre. `claro` lo adapta a fondos oscuros. */
export function logo(claro = false): HTMLAnchorElement {
  return h(
    'a',
    { href: '/', class: 'group flex shrink-0 items-center gap-2.5 rounded-xl', 'aria-label': 'Conserjería Digital, inicio' },
    h(
      'span',
      { class: 'grid h-9 w-9 place-items-center rounded-[11px] bg-linear-135 from-[#ff7eb3] to-marca-500 text-white shadow-[0_6px_16px_-6px_rgb(122_108_255/0.8)] transition group-hover:scale-105' },
      icono('etiqueta', 'h-[18px] w-[18px]'),
    ),
    h('span', { class: `text-[17px] font-extrabold tracking-tight ${claro ? 'text-white' : 'text-tinta'}` }, 'Conserjería'),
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

  /** Navegación en píldoras: la activa es blanca y elevada, como una pestaña de iOS. */
  function navegacion(sesion: Sesion, pathname: string): HTMLElement {
    const menu = enlacesPara(sesion.usuario.rol);
    // Solo se marca el enlace más específico ("/admin/supervision" y no también "/admin").
    const actual = menu
      .filter(({ href }) => esActivo(href, pathname))
      .reduce<string | null>((mejor, { href }) => (mejor && mejor.length >= href.length ? mejor : href), null);
    const enlaces = menu.map(({ texto, corto, href, icono: nombreIcono }) => {
      const activo = href === actual;
      return h(
        'a',
        {
          href,
          'aria-current': activo ? 'page' : null,
          // Móvil: pestaña apilada (icono sobre etiqueta corta) para que quepan hasta cinco.
          class:
            'flex min-h-12 min-w-0 flex-auto flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-[11px] font-semibold transition ' +
            'sm:min-h-10 sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm ' +
            (activo ? 'bg-white text-tinta shadow-[0_2px_10px_-2px_rgb(60_40_120/0.25)]' : 'text-suave hover:bg-white/60 hover:text-tinta'),
        },
        icono(nombreIcono, `h-[18px] w-[18px] sm:h-4 sm:w-4 ${activo ? 'text-marca-500' : ''}`),
        // Solo una de las dos etiquetas es visible (y por tanto forma el nombre accesible).
        h('span', { class: 'whitespace-nowrap sm:hidden' }, corto),
        h('span', { class: 'hidden sm:inline' }, texto),
      );
    });
    return h('nav', { 'aria-label': 'Principal', class: 'flex gap-1' }, enlaces);
  }

  function usuario(sesion: Sesion): HTMLElement {
    const { nombre, rol } = sesion.usuario;
    const entidad = obtenerEntidadActiva();
    const detalle = rol === 'CLIENTE' && entidad ? `Cliente · ${entidad.nombre}` : textoRol(rol);
    return h(
      'div',
      { class: 'flex shrink-0 items-center gap-2' },
      h(
        'div',
        { class: 'flex items-center gap-2.5' },
        h(
          'p',
          { class: 'hidden text-right leading-tight lg:block' },
          h('span', { class: 'block max-w-40 truncate text-sm font-bold text-tinta', 'data-testid': 'usuario-nombre', title: nombre }, nombre),
          h('span', { class: 'block text-[11px] font-semibold text-suave' }, detalle),
        ),
        h(
          'span',
          {
            class: 'grid h-9 w-9 place-items-center rounded-full bg-linear-135 from-[#ffb86b] to-[#ff7eb3] text-xs font-extrabold text-white',
            title: nombre,
            'aria-hidden': 'true',
          },
          iniciales(nombre),
        ),
      ),
      h(
        'button',
        {
          type: 'button',
          class: 'grid h-10 w-10 place-items-center rounded-xl text-suave transition hover:bg-white/70 hover:text-tinta',
          'data-testid': 'cerrar-sesion',
          'aria-label': 'Cerrar sesión',
          title: 'Cerrar sesión',
          onclick: opciones.alCerrarSesion,
        },
        icono('salir', 'h-[18px] w-[18px]'),
      ),
    );
  }

  function piePagina(): HTMLElement {
    return h(
      'div',
      { class: 'mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs font-medium text-suave sm:px-6' },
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

    // Cabecera flotante y pegajosa: el cristal deja ver el fondo al hacer scroll.
    cabecera.className = 'sticky top-0 z-30 px-3 pt-3 sm:px-5 sm:pt-4 print:hidden';
    pie.className = 'mt-auto print:hidden';
    pie.replaceChildren(piePagina());
    contenido.className = 'mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-8 outline-none sm:px-6 sm:pt-12 print:max-w-none print:p-0';

    if (modo === 'app' && sesion) {
      cabecera.replaceChildren(
        h(
          'div',
          { class: 'cristal mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 rounded-[18px] p-2 pl-4 md:grid-cols-[1fr_auto_1fr]' },
          logo(),
          // En móvil la navegación ocupa su propia fila, debajo.
          h('div', { class: 'order-last col-span-2 md:order-none md:col-span-1' }, navegacion(sesion, pathname)),
          h('div', { class: 'justify-self-end' }, usuario(sesion)),
        ),
      );
    } else {
      cabecera.replaceChildren(
        h(
          'div',
          { class: 'cristal mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-[18px] p-2 pl-4' },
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
