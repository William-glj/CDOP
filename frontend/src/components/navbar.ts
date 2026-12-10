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
  CLIENTE: [
    { texto: 'Mis pérdidas', corto: 'Pérdidas', href: '/perdidas', icono: 'etiqueta' },
    { texto: 'Objetos encontrados', corto: 'Encontrados', href: '/hallazgos', icono: 'buscar' },
    { texto: 'Mis reclamaciones', corto: 'Reclamaciones', href: '/reclamaciones', icono: 'portapapeles' },
  ],
  GESTOR: [
    { texto: 'Reclamaciones', corto: 'Reclamaciones', href: '/gestor/reclamaciones', icono: 'portapapeles' },
    { texto: 'Hallazgos', corto: 'Hallazgos', href: '/gestor/hallazgos', icono: 'caja' },
    { texto: 'Zonas', corto: 'Zonas', href: '/gestor/zonas', icono: 'ubicacion' },
    { texto: 'Mi entidad', corto: 'Entidad', href: '/gestor/entidad', icono: 'documento' },
    { texto: 'Estadísticas', corto: 'Datos', href: '/gestor/estadisticas', icono: 'grafico' },
  ],
  SUPERADMIN: [
    { texto: 'Entidades', corto: 'Entidades', href: '/admin', icono: 'caja' },
    { texto: 'Supervisión', corto: 'Supervisión', href: '/admin/supervision', icono: 'buscar' },
    { texto: 'Estadísticas', corto: 'Datos', href: '/admin/estadisticas', icono: 'grafico' },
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
