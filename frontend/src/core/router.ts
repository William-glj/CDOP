// Router SPA propio basado en la History API, con parámetros de ruta y guardias por rol.
import type { Rol } from '../types/entities';

export interface OpcionesNavegacion {
  reemplazar?: boolean;
}

export interface ContextoRuta {
  params: Record<string, string>;
  query: URLSearchParams;
  navegar: (destino: string, opciones?: OpcionesNavegacion) => void;
}

export type Vista = (ctx: ContextoRuta) => HTMLElement | Promise<HTMLElement>;

export interface Ruta {
  ruta: string;
  vista?: Vista;
  titulo?: string;
  /** Si se indica, solo esos roles pueden entrar (y exige sesión). */
  roles?: Rol[];
  /** Solo para usuarios sin sesión (login, registro). */
  soloInvitados?: boolean;
  /** Ruta que solo redirige (p. ej. "/" → inicio según el rol). */
  redirigir?: (rol: Rol | null) => string;
}

export type ResultadoGuardia = { permitido: true } | { permitido: false; destino: string };

interface RutaCompilada {
  definicion: Ruta;
  regex: RegExp;
  claves: string[];
}

export function rutaInicio(rol: Rol | null): string {
  if (rol === 'CLIENTE') return '/entidades';
  if (rol === 'GESTOR') return '/gestor/reclamaciones';
  if (rol === 'SUPERADMIN') return '/admin';
  return '/login';
}

/** Solo admite rutas internas ("/algo"), para evitar redirecciones abiertas. */
export function destinoSeguro(destino: string | null): string | null {
  if (!destino || !destino.startsWith('/') || destino.startsWith('//')) return null;
  return destino;
}

/** Convierte "/perdidas/:id" en una expresión regular y la lista de claves. */
export function compilarRuta(patron: string): { regex: RegExp; claves: string[] } {
  const claves: string[] = [];
  const cuerpo = patron
    .replace(/\/+$/, '')
    .split('/')
    .map((segmento) => {
      if (segmento.startsWith(':')) {
        claves.push(segmento.slice(1));
        return '([^/]+)';
      }
      return segmento.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  return { regex: new RegExp(`^${cuerpo}/?$`), claves };
}

export function encontrarRuta(
  rutas: Ruta[],
  pathname: string,
): { ruta: Ruta; params: Record<string, string> } | null {
  for (const ruta of rutas) {
    const { regex, claves } = compilarRuta(ruta.ruta);
    const resultado = regex.exec(pathname);
    if (resultado) {
      return { ruta, params: extraerParams(claves, resultado) };
    }
  }
  return null;
}

function extraerParams(claves: string[], resultado: RegExpExecArray): Record<string, string> {
  const params: Record<string, string> = {};
  claves.forEach((clave, i) => {
    params[clave] = decodeURIComponent(resultado[i + 1] ?? '');
  });
  return params;
}

export function resolverGuardia(ruta: Ruta, rol: Rol | null, pathname = '/'): ResultadoGuardia {
  if (ruta.redirigir) {
    return { permitido: false, destino: ruta.redirigir(rol) };
  }
  if (ruta.soloInvitados && rol) {
    return { permitido: false, destino: rutaInicio(rol) };
  }
  if (ruta.roles) {
    if (!rol) {
      return { permitido: false, destino: `/login?next=${encodeURIComponent(pathname)}` };
    }
    if (!ruta.roles.includes(rol)) {
      return { permitido: false, destino: '/403' };
    }
  }
  return { permitido: true };
}

export interface OpcionesRouter {
  obtenerRol: () => Rol | null;
  noEncontrada: Vista;
  vistaError?: (error: unknown) => HTMLElement;
  alCambiar?: (pathname: string) => void;
  tituloBase?: string;
}

export class Router {
  private readonly compiladas: RutaCompilada[];
  private contadorRender = 0;

  private readonly alPulsar = (evento: MouseEvent): void => {
    if (
      evento.defaultPrevented ||
      evento.button !== 0 ||
      evento.metaKey ||
      evento.ctrlKey ||
      evento.shiftKey ||
      evento.altKey
    ) {
      return;
    }
    const objetivo = evento.target;
    if (!(objetivo instanceof Element)) return;
    const enlace = objetivo.closest('a');
    if (!enlace || !enlace.hasAttribute('href')) return;
    if ((enlace.target && enlace.target !== '_self') || enlace.hasAttribute('download')) return;

    const url = new URL(enlace.href, window.location.href);
    if (url.origin !== window.location.origin) return;

    evento.preventDefault();
    void this.navegar(url.pathname + url.search);
  };

  private readonly alRetroceder = (): void => {
    void this.renderizar();
  };

  constructor(
    private readonly contenedor: HTMLElement,
    rutas: Ruta[],
    private readonly opciones: OpcionesRouter,
  ) {
    this.compiladas = rutas.map((definicion) => ({ definicion, ...compilarRuta(definicion.ruta) }));
  }

  iniciar(): Promise<void> {
    window.addEventListener('popstate', this.alRetroceder);
    document.addEventListener('click', this.alPulsar);
    return this.renderizar();
  }

  detener(): void {
    window.removeEventListener('popstate', this.alRetroceder);
    document.removeEventListener('click', this.alPulsar);
  }

  navegar(destino: string, opciones: OpcionesNavegacion = {}): Promise<void> {
    const actual = window.location.pathname + window.location.search;
    if (opciones.reemplazar || destino === actual) {
      window.history.replaceState(null, '', destino);
    } else {
      window.history.pushState(null, '', destino);
    }
    return this.renderizar();
  }

  private buscar(pathname: string): { ruta: Ruta; params: Record<string, string> } | null {
    for (const { definicion, regex, claves } of this.compiladas) {
      const resultado = regex.exec(pathname);
      if (resultado) return { ruta: definicion, params: extraerParams(claves, resultado) };
    }
    return null;
  }

  async renderizar(): Promise<void> {
    const id = ++this.contadorRender;
    const { pathname, search } = window.location;
    const encontrada = this.buscar(pathname);

    if (encontrada) {
      const guardia = resolverGuardia(encontrada.ruta, this.opciones.obtenerRol(), pathname + search);
      if (!guardia.permitido) {
        await this.navegar(guardia.destino, { reemplazar: true });
        return;
      }
    }

    const ctx: ContextoRuta = {
      params: encontrada?.params ?? {},
      query: new URLSearchParams(search),
      navegar: (destino, opciones) => {
        void this.navegar(destino, opciones);
      },
    };

    const vista = encontrada?.ruta.vista ?? this.opciones.noEncontrada;
    this.contenedor.setAttribute('aria-busy', 'true');

    let nodo: HTMLElement;
    try {
      nodo = await vista(ctx);
    } catch (error) {
      nodo = this.opciones.vistaError
        ? this.opciones.vistaError(error)
        : Object.assign(document.createElement('p'), { textContent: 'Error al cargar la página' });
    }

    // Si mientras cargaba se navegó a otra ruta, se descarta este resultado.
    if (id !== this.contadorRender) return;

    this.contenedor.replaceChildren(nodo);
    this.contenedor.removeAttribute('aria-busy');

    const base = this.opciones.tituloBase ?? '';
    const titulo = encontrada?.ruta.titulo;
    document.title = titulo ? `${titulo} · ${base}` : base;
    this.opciones.alCambiar?.(pathname);
  }
}
