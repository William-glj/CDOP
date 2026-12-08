// Menú de navegación según el rol.
import type { Rol } from '../types/entities';
import type { NombreIcono } from './iconos';

export interface EnlaceMenu {
  texto: string;
  /** Etiqueta breve para la barra de pestañas del móvil. */
  corto: string;
  href: string;
  icono: NombreIcono;
}

const MENU: Record<Rol | 'INVITADO', EnlaceMenu[]> = {
  ALUMNO: [
    { texto: 'Mis pérdidas', corto: 'Pérdidas', href: '/perdidas', icono: 'etiqueta' },
    { texto: 'Objetos encontrados', corto: 'Encontrados', href: '/hallazgos', icono: 'buscar' },
    { texto: 'Mis reclamaciones', corto: 'Reclamaciones', href: '/reclamaciones', icono: 'portapapeles' },
  ],
  CONSERJERIA: [
    { texto: 'Reclamaciones', corto: 'Reclamaciones', href: '/conserjeria/reclamaciones', icono: 'portapapeles' },
    { texto: 'Hallazgos', corto: 'Hallazgos', href: '/conserjeria/hallazgos', icono: 'caja' },
  ],
  INVITADO: [
    { texto: 'Entrar', corto: 'Entrar', href: '/login', icono: 'usuario' },
    { texto: 'Crear cuenta', corto: 'Crear cuenta', href: '/registro', icono: 'mas' },
  ],
};

export function enlacesPara(rol: Rol | null): EnlaceMenu[] {
  return MENU[rol ?? 'INVITADO'];
}

/** Un enlace está activo si coincide con la ruta o es un prefijo de ella ("/perdidas/123"). */
export function esActivo(href: string, pathname: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
