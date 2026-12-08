// Componentes de interfaz reutilizables. Todos devuelven nodos del DOM nativos.
// El texto se inserta siempre como nodo de texto (nunca con innerHTML), así que
// los datos que escribe el usuario no pueden inyectar HTML (protección XSS).
import { ApiError } from '../core/apiClient';
import type { Estado } from '../types/entities';
import { infoEstado } from '../utils/formato';
import type { Errores } from '../utils/validacion';
import { estiloCategoria, icono } from './iconos';
import type { NombreIcono } from './iconos';

export type ValorAtributo = string | number | boolean | null | undefined | ((evento: Event) => void);
export type Hijo = Node | string | number | null | undefined | false;

export function h<K extends keyof HTMLElementTagNameMap>(
  etiqueta: K,
  atributos: Record<string, ValorAtributo> = {},
  ...hijos: Array<Hijo | Hijo[]>
): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (typeof valor === 'function') {
      elemento.addEventListener(nombre.replace(/^on/, '').toLowerCase(), valor);
    } else if (nombre === 'class') {
      elemento.className = String(valor);
    } else {
      elemento.setAttribute(nombre, valor === true ? '' : String(valor));
    }
  }
  for (const hijo of hijos.flat()) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    elemento.append(hijo instanceof Node ? hijo : String(hijo));
  }
  return elemento;
}

// --- Botones y enlaces ---

export type Variante = 'primario' | 'secundario' | 'peligro' | 'exito' | 'fantasma' | 'acento' | 'claro';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-600 text-white hover:bg-marca-700 active:bg-marca-800',
  secundario: 'bg-white text-marca-700 ring-1 ring-inset ring-marca-300 hover:bg-marca-50 hover:ring-marca-400',
  peligro: 'bg-white text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50 data-[confirmando=true]:bg-rose-600 data-[confirmando=true]:text-white data-[confirmando=true]:ring-rose-600',
  exito: 'bg-emerald-700 text-white hover:bg-emerald-800 data-[confirmando=true]:bg-emerald-800',
  fantasma: 'text-slate-600 hover:bg-marca-50 hover:text-marca-800 data-[confirmando=true]:bg-rose-50 data-[confirmando=true]:text-rose-700',
  // Acción principal de cada página: azul marino con un filete ocre inferior.
  acento: 'bg-marca-600 text-white shadow-[inset_0_-3px_0_var(--color-amber-500)] hover:bg-marca-700',
  // Acción secundaria de cabecera (p. ej. "Volver"): enlace sobrio sobre el papel.
  claro: 'bg-transparent text-marca-700 ring-1 ring-inset ring-linea hover:bg-white hover:ring-marca-300',
};

const BASE_BOTON =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors duration-200 ' +
  'disabled:pointer-events-none disabled:opacity-60';

export function claseBoton(variante: Variante = 'primario', pequeno = false): string {
  return `${BASE_BOTON} ${pequeno ? 'min-h-10 px-4 py-2 text-sm' : 'min-h-11 px-5 py-2.5 text-sm'} ${VARIANTES[variante]}`;
}

export function boton(
  texto: string,
  opciones: {
    variante?: Variante;
    tipo?: 'button' | 'submit';
    alPulsar?: (evento: Event) => void;
    pequeno?: boolean;
    testid?: string;
    icono?: NombreIcono;
    iconoFinal?: NombreIcono;
  } = {},
): HTMLButtonElement {
  const tam = opciones.pequeno ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return h(
    'button',
    {
      type: opciones.tipo ?? 'button',
      class: claseBoton(opciones.variante, opciones.pequeno),
      'data-testid': opciones.testid,
      onclick: opciones.alPulsar,
    },
    opciones.icono ? icono(opciones.icono, tam) : null,
    texto,
    opciones.iconoFinal ? icono(opciones.iconoFinal, tam) : null,
  );
}

/** Enlace interno: el router intercepta el clic y navega sin recargar. */
export function enlace(
  texto: string,
  href: string,
  clase = 'font-semibold text-marca-700 underline-offset-4 hover:text-marca-800 hover:underline',
): HTMLAnchorElement {
  return h('a', { href, class: clase }, texto);
}

/** Enlace con aspecto de botón. */
export function enlaceBoton(
  texto: string,
  href: string,
  opciones: { variante?: Variante; pequeno?: boolean; icono?: NombreIcono; iconoFinal?: NombreIcono; testid?: string } = {},
): HTMLAnchorElement {
  const tam = opciones.pequeno ? 'h-3.5 w-3.5' : 'h-4 w-4';
  return h(
    'a',
    { href, class: claseBoton(opciones.variante ?? 'secundario', opciones.pequeno), 'data-testid': opciones.testid },
    opciones.icono ? icono(opciones.icono, tam) : null,
    texto,
    opciones.iconoFinal ? icono(opciones.iconoFinal, tam) : null,
  );
}

/** Desactiva el botón mientras dura la acción asíncrona y luego restaura su contenido. */
export async function conCarga<T>(btn: HTMLButtonElement, accion: () => Promise<T>): Promise<T> {
  const contenido = [...btn.childNodes];
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.replaceChildren(
    h('span', { class: 'h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent', 'aria-hidden': 'true' }),
    'Procesando…',
  );
  try {
    return await accion();
  } finally {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.replaceChildren(...contenido);
  }
}

/** Botón que pide un segundo clic para confirmar (sin usar window.confirm). */
export function botonConfirmable(
  texto: string,
  textoConfirmar: string,
  variante: Variante,
  alConfirmar: () => Promise<void>,
  testid?: string,
): HTMLButtonElement {
  const btn = boton(texto, { variante, pequeno: variante === 'fantasma', testid });
  let temporizador: number | undefined;
  btn.addEventListener('click', () => {
    if (btn.dataset.confirmando !== 'true') {
      btn.dataset.confirmando = 'true';
      btn.textContent = textoConfirmar;
      temporizador = window.setTimeout(() => {
        delete btn.dataset.confirmando;
        btn.textContent = texto;
      }, 4000);
      return;
    }
    window.clearTimeout(temporizador);
    delete btn.dataset.confirmando;
    btn.textContent = texto;
    void conCarga(btn, alConfirmar);
  });
  return btn;
}

// --- Formularios ---

export interface OpcionesCampo {
  etiqueta: string;
  nombre: string;
  tipo?: 'text' | 'email' | 'password' | 'date' | 'textarea' | 'select';
  valor?: string;
  placeholder?: string;
  ayuda?: string;
  opciones?: readonly string[];
  autocompletar?: string;
  max?: string;
}

export const CLASE_CONTROL =
  'mt-1.5 block w-full rounded-md border-0 bg-white px-3.5 py-2.5 text-tinta ' +
  'ring-1 ring-inset ring-linea transition placeholder:text-slate-500 ' +
  'hover:ring-marca-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-marca-500 ' +
  'aria-[invalid=true]:bg-rose-50/60 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-400 sm:text-sm';

export function campo(o: OpcionesCampo): HTMLDivElement {
  const id = `campo-${o.nombre}`;
  const comunes = {
    id,
    name: o.nombre,
    class: CLASE_CONTROL,
    'aria-describedby': o.ayuda ? `ayuda-${o.nombre} error-${o.nombre}` : `error-${o.nombre}`,
  };

  let control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  if (o.tipo === 'textarea') {
    control = h('textarea', { ...comunes, rows: 3, placeholder: o.placeholder });
  } else if (o.tipo === 'select') {
    control = h(
      'select',
      comunes,
      h('option', { value: '' }, 'Selecciona…'),
      (o.opciones ?? []).map((opcion) => h('option', { value: opcion }, opcion)),
    );
  } else {
    control = h('input', {
      ...comunes,
      type: o.tipo ?? 'text',
      placeholder: o.placeholder,
      autocomplete: o.autocompletar,
      max: o.max,
    });
  }
  if (o.valor !== undefined) control.value = o.valor;

  return h(
    'div',
    {},
    h('label', { for: id, class: 'block text-sm font-semibold text-tinta' }, o.etiqueta),
    control,
    o.ayuda ? h('p', { id: `ayuda-${o.nombre}`, class: 'mt-1.5 text-xs text-slate-500' }, o.ayuda) : null,
    h('p', { id: `error-${o.nombre}`, class: 'mt-1.5 hidden text-sm font-medium text-rose-600', 'data-error-de': o.nombre }),
  );
}

export function valorCampo(form: HTMLFormElement, nombre: string): string {
  const control = form.elements.namedItem(nombre);
  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLTextAreaElement ||
    control instanceof HTMLSelectElement
  ) {
    return control.value.trim();
  }
  return '';
}

export function limpiarErrores(form: HTMLFormElement): void {
  for (const p of form.querySelectorAll<HTMLElement>('[data-error-de]')) {
    p.textContent = '';
    p.classList.add('hidden');
  }
  for (const control of form.querySelectorAll('[aria-invalid]')) {
    control.removeAttribute('aria-invalid');
  }
}

export function mostrarErrores(form: HTMLFormElement, errores: Errores): void {
  let primero: HTMLElement | null = null;
  for (const [nombre, mensaje] of Object.entries(errores)) {
    const p = form.querySelector<HTMLElement>(`[data-error-de="${nombre}"]`);
    if (p) {
      p.textContent = mensaje;
      p.classList.remove('hidden');
    }
    const control = form.querySelector<HTMLElement>(`[name="${nombre}"]`);
    if (control) {
      control.setAttribute('aria-invalid', 'true');
      primero ??= control;
    }
  }
  primero?.focus();
}

/** Convierte el `detalle` de un error 400 de la API en errores por campo. */
export function erroresDeApi(error: unknown): Errores {
  const errores: Errores = {};
  if (error instanceof ApiError) {
    for (const { campo: nombre, mensaje } of error.detalle) {
      if (nombre) errores[nombre] = mensaje;
    }
  }
  return errores;
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return 'Ha ocurrido un error inesperado';
}

// --- Avisos ---

export type TipoAviso = 'error' | 'exito' | 'info' | 'aviso';

const AVISOS: Record<TipoAviso, { clase: string; icono: NombreIcono }> = {
  error: { clase: 'border-rose-600 bg-rose-50 text-rose-800 ring-rose-200', icono: 'alerta' },
  exito: { clase: 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-emerald-200', icono: 'checkCirculo' },
  info: { clase: 'border-marca-500 bg-marca-50 text-marca-800 ring-marca-200', icono: 'info' },
  aviso: { clase: 'border-amber-600 bg-amber-50 text-amber-900 ring-amber-200', icono: 'alerta' },
};

export function alerta(tipo: TipoAviso, mensaje: string): HTMLDivElement {
  const { clase, icono: nombreIcono } = AVISOS[tipo];
  return h(
    'div',
    { role: tipo === 'error' ? 'alert' : 'status', class: `flex items-start gap-2.5 rounded-md border-l-4 px-4 py-3 text-sm font-medium ring-1 ${clase}` },
    icono(nombreIcono, 'mt-px h-4 w-4'),
    h('span', {}, mensaje),
  );
}

export function toast(mensaje: string, tipo: TipoAviso = 'exito'): void {
  let zona = document.getElementById('toasts');
  if (!zona) {
    zona = h('div', {
      id: 'toasts',
      class: 'pointer-events-none fixed bottom-6 left-1/2 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-4 sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0',
      'aria-live': 'polite',
    });
    document.body.append(zona);
  }
  const aviso = h(
    'div',
    {
      class: 'pointer-events-auto flex animate-entrar items-start gap-3 rounded-md border-l-4 border-amber-500 bg-marca-900 px-4 py-3.5 text-sm font-medium text-white shadow-elevada',
      'data-testid': 'toast',
      role: 'status',
    },
    icono(tipo === 'error' ? 'alerta' : tipo === 'exito' ? 'checkCirculo' : 'info', `mt-px h-4 w-4 ${tipo === 'error' ? 'text-rose-300' : tipo === 'aviso' ? 'text-amber-300' : 'text-emerald-300'}`),
    h('span', {}, mensaje),
  );
  zona.append(aviso);
  window.setTimeout(() => aviso.remove(), 4000);
}

// --- Bloques visuales ---

export function tarjeta(hijos: Hijo[], extra = '', atributos: Record<string, ValorAtributo> = {}): HTMLElement {
  return h(
    'article',
    { ...atributos, class: `relative rounded-lg border border-linea bg-white p-5 sm:p-6 ${extra}`.trim() },
    hijos,
  );
}

export function insigniaEstado(estado: Estado): HTMLSpanElement {
  const { texto, clase } = infoEstado(estado);
  return h(
    'span',
    {
      class: `inline-flex shrink-0 items-center rounded-sm px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ring-1 ring-inset ${clase}`,
      'data-estado': estado,
    },
    texto,
  );
}

/** Icono de la categoría del objeto, en un sello sobrio del color del centro. */
export function iconoCategoria(categoria: string, grande = false): HTMLSpanElement {
  const estilo = estiloCategoria(categoria);
  return h(
    'span',
    {
      class: `grid shrink-0 place-items-center rounded-md bg-marca-50 text-marca-600 ring-1 ring-inset ring-marca-100 ${grande ? 'h-12 w-12' : 'h-10 w-10'}`,
      title: categoria,
    },
    icono(estilo.icono, grande ? 'h-6 w-6' : 'h-5 w-5'),
  );
}

export function chip(texto: string): HTMLSpanElement {
  return h('span', { class: 'inline-flex rounded-sm bg-marca-50 px-2 py-0.5 text-xs font-semibold text-marca-700 ring-1 ring-inset ring-marca-100' }, texto);
}

/** Línea de metadato con icono: "📍 Biblioteca". */
export function metadato(nombreIcono: NombreIcono, ...contenido: Hijo[]): HTMLSpanElement {
  return h('span', { class: 'inline-flex items-center gap-1.5 text-sm text-slate-600' }, icono(nombreIcono, 'h-4 w-4 text-marca-400'), ...contenido);
}

export function vacio(mensaje: string, accion?: Node, nombreIcono: NombreIcono = 'caja'): HTMLDivElement {
  return h(
    'div',
    { class: 'flex flex-col items-center rounded-lg border border-dashed border-marca-300 bg-white/70 px-6 py-12 text-center', 'data-testid': 'vacio' },
    h('span', { class: 'grid h-12 w-12 place-items-center rounded-full bg-marca-50 text-marca-500 ring-1 ring-marca-100' }, icono(nombreIcono, 'h-6 w-6')),
    h('p', { class: 'mt-4 max-w-sm font-display text-lg leading-snug text-tinta' }, mensaje),
    accion ? h('div', { class: 'mt-5' }, accion) : null,
  );
}

export function dato(etiqueta: string, valor: Hijo | Hijo[]): HTMLDivElement {
  return h(
    'div',
    { class: 'border-l-2 border-marca-200 pl-3' },
    h('dt', { class: 'text-[11px] font-bold uppercase tracking-wider text-slate-500' }, etiqueta),
    h('dd', { class: 'mt-1 text-sm font-semibold text-tinta' }, valor),
  );
}

export type Tono = 'marca' | 'ambar' | 'cielo' | 'rosa' | 'piedra';

// Solo el icono lleva color: las cifras se leen en tinta sobre el papel.
const TONOS: Record<Tono, string> = {
  marca: 'text-marca-500',
  ambar: 'text-amber-700',
  cielo: 'text-sky-700',
  rosa: 'text-rose-700',
  piedra: 'text-slate-500',
};

/** Cifra destacada: número en serif grande con su etiqueta, como en una memoria del centro. */
export function estadistica(nombreIcono: NombreIcono, valor: number, etiqueta: string, tono: Tono = 'marca'): HTMLElement {
  return h(
    'div',
    { class: 'px-3 py-4 first:pl-0 sm:px-6', 'data-testid': 'estadistica' },
    h('p', { class: 'font-display text-4xl font-semibold leading-none text-marca-700 sm:text-5xl' }, String(valor)),
    h(
      'p',
      { class: 'mt-2 flex items-start gap-1.5 text-xs font-semibold leading-snug text-slate-600 sm:text-sm' },
      icono(nombreIcono, `mt-px hidden h-4 w-4 sm:block ${TONOS[tono]}`),
      etiqueta,
    ),
  );
}

/** Franja de cifras separadas por filetes verticales. */
export function rejillaEstadisticas(...tarjetas: HTMLElement[]): HTMLDivElement {
  return h('div', { class: 'grid grid-cols-3 divide-x divide-linea border-b border-linea' }, tarjetas);
}

export interface CabeceraPagina {
  titulo: string;
  subtitulo?: string;
  acciones?: Node;
  antetitulo?: string;
  /** Contenido bajo el título (normalmente la franja de cifras). */
  lateral?: Node;
}

/**
 * Página con cabecera editorial: antetítulo en versalitas, título en serif,
 * entradilla y acciones a la derecha, separados del contenido por un filete.
 */
export function pagina(cabecera: CabeceraPagina, ...contenido: Hijo[]): HTMLElement {
  const principal = h(
    'header',
    { class: 'flex flex-col gap-5 border-b-2 border-marca-700 pb-6 md:flex-row md:items-end md:justify-between' },
    h(
      'div',
      { class: 'max-w-2xl' },
      cabecera.antetitulo
        ? h('p', { class: 'mb-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-800' }, cabecera.antetitulo)
        : null,
      h('h1', { class: 'text-4xl font-semibold leading-[1.05] text-marca-800 sm:text-5xl' }, cabecera.titulo),
      cabecera.subtitulo ? h('p', { class: 'mt-3 text-base leading-relaxed text-slate-600' }, cabecera.subtitulo) : null,
    ),
    cabecera.acciones ? h('div', { class: 'flex shrink-0 flex-wrap items-center gap-2' }, cabecera.acciones) : null,
  );
  return h(
    'section',
    { class: 'animate-entrar space-y-8' },
    h('div', {}, principal, cabecera.lateral ?? null),
    ...contenido,
  );
}

/** Título de sección dentro de una página. */
export function seccion(titulo: string, extra?: Hijo): HTMLElement {
  return h(
    'div',
    { class: 'flex items-end justify-between gap-3 border-b border-linea pb-2' },
    h('h2', { class: 'text-2xl font-semibold text-marca-800' }, titulo),
    extra ?? null,
  );
}

/** Pestañas de filtro con aspecto de control segmentado; llama a `alCambiar` con el valor elegido. */
export function pestanas<T extends string>(
  opciones: Array<{ valor: T; texto: string; cuenta?: number }>,
  activa: T,
  alCambiar: (valor: T) => void,
): HTMLDivElement {
  const contenedor = h('div', {
    class: 'flex max-w-full gap-1 overflow-x-auto border-b border-linea sm:gap-4',
    role: 'tablist',
  });
  const pintar = (actual: T): void => {
    contenedor.replaceChildren(
      ...opciones.map(({ valor, texto, cuenta }) => {
        const seleccionada = valor === actual;
        return h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': String(seleccionada),
            class:
              '-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-2 py-2 text-sm font-semibold transition-colors ' +
              (seleccionada ? 'border-marca-700 text-marca-800' : 'border-transparent text-slate-600 hover:border-marca-300 hover:text-marca-800'),
            onclick: () => {
              pintar(valor);
              alCambiar(valor);
            },
          },
          texto,
          cuenta !== undefined
            ? h(
                'span',
                {
                  class:
                    'rounded-sm px-1.5 py-px text-xs font-semibold ' +
                    (seleccionada ? 'bg-marca-700 text-white' : 'bg-marca-50 text-marca-700'),
                  'aria-label': `${cuenta} elementos`,
                },
                String(cuenta),
              )
            : null,
        );
      }),
    );
  };
  pintar(activa);
  return contenedor;
}
