import { obtenerEntidadActiva, obtenerSesion } from '../core/state';
import type { Rol } from '../types/entities';
import { boton, h } from './ui';

interface EnlaceMenu {
  texto: string;
  href: string;
}

const MENU: Record<Rol | 'INVITADO', EnlaceMenu[]> = {
  CLIENTE: [
    { texto: 'Mis pérdidas', href: '/perdidas' },
    { texto: 'Objetos encontrados', href: '/hallazgos' },
    { texto: 'Mis reclamaciones', href: '/reclamaciones' },
  ],
  GESTOR: [
    { texto: 'Reclamaciones', href: '/gestor/reclamaciones' },
    { texto: 'Hallazgos', href: '/gestor/hallazgos' },
    { texto: 'Zonas', href: '/gestor/zonas' },
    { texto: 'Mi entidad', href: '/gestor/entidad' },
  ],
  SUPERADMIN: [
    { texto: 'Entidades', href: '/admin' },
    { texto: 'Supervisión', href: '/admin/supervision' },
  ],
  INVITADO: [
    { texto: 'Entrar', href: '/login' },
    { texto: 'Crear cuenta', href: '/registro' },
  ],
};

export function enlacesPara(rol: Rol | null): EnlaceMenu[] {
  return MENU[rol ?? 'INVITADO'];
}

/** Un enlace está activo si coincide con la ruta o es un prefijo de ella ("/perdidas/123"). */
export function esActivo(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function textoRol(rol: Rol): string {
  if (rol === 'SUPERADMIN') return 'Superadmin';
  if (rol === 'GESTOR') return 'Gestor/a';
  return 'Cliente';
}

export function crearNavbar(opciones: { alCerrarSesion: () => void }): {
  elemento: HTMLElement;
  actualizar: (pathname: string) => void;
} {
  const elemento = h('header', { class: 'border-b border-slate-200 bg-white' });

  const actualizar = (pathname: string): void => {
    const sesion = obtenerSesion();
    const rol = sesion?.usuario.rol ?? null;

    const enlaces = enlacesPara(rol).map(({ texto, href }) => {
      const activo = esActivo(href, pathname);
      return h(
        'a',
        {
          href,
          'aria-current': activo ? 'page' : null,
          class:
            'rounded-lg px-3 py-2 text-sm font-medium transition ' +
            (activo ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'),
        },
        texto,
      );
    });

    const entidad = obtenerEntidadActiva();

    const usuario = sesion
      ? h(
          'div',
          { class: 'flex items-center gap-3' },
          h(
            'div',
            { class: 'text-right leading-tight' },
            h('p', { class: 'text-sm font-medium text-slate-800', 'data-testid': 'usuario-nombre' }, sesion.usuario.nombre),
            h(
              'p',
              { class: 'text-xs text-slate-500' },
              sesion.usuario.rol === 'CLIENTE' && entidad
                ? `${textoRol(sesion.usuario.rol)} · ${entidad.nombre}`
                : textoRol(sesion.usuario.rol),
            ),
          ),
          boton('Salir', { variante: 'secundario', pequeno: true, alPulsar: opciones.alCerrarSesion, testid: 'cerrar-sesion' }),
        )
      : null;

    elemento.replaceChildren(
      h(
        'div',
        { class: 'mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3' },
        h(
          'a',
          { href: '/', class: 'flex items-center gap-2 text-lg font-bold text-slate-900' },
          h('span', { class: 'grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white', 'aria-hidden': 'true' }, 'CD'),
          'Objetos Perdidos',
        ),
        h('nav', { class: 'flex flex-wrap gap-1', 'aria-label': 'Principal' }, enlaces),
        usuario,
      ),
    );
  };

  return { elemento, actualizar };
}
