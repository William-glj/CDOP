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
  // Acción principal: degradado violeta con sombra de color.
  primario: 'degradado text-white shadow-boton hover:-translate-y-px active:translate-y-0',
  acento: 'degradado text-white shadow-boton hover:-translate-y-px active:translate-y-0',
  // Secundaria: cristal blanco con filete fino.
  secundario: 'bg-white/75 text-tinta ring-1 ring-inset ring-tinta/10 hover:bg-white hover:ring-marca-300',
  claro: 'bg-white/60 text-tinta ring-1 ring-inset ring-tinta/10 hover:bg-white',
  peligro: 'bg-white/75 text-rose-700 ring-1 ring-inset ring-rose-200 hover:bg-rose-50 data-[confirmando=true]:bg-rose-600 data-[confirmando=true]:text-white data-[confirmando=true]:ring-rose-600',
  exito: 'bg-linear-135 from-emerald-500 to-teal-600 text-white shadow-[0_10px_22px_-10px_rgb(16_185_129/0.8)] hover:from-emerald-600 hover:to-teal-700 data-[confirmando=true]:from-emerald-700 data-[confirmando=true]:to-teal-800',
  fantasma: 'text-suave hover:bg-white/70 hover:text-tinta data-[confirmando=true]:bg-rose-50 data-[confirmando=true]:text-rose-700',
};

const BASE_BOTON =
  'inline-flex items-center justify-center gap-2 rounded-[14px] font-bold transition duration-200 ' +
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
  clase = 'font-bold text-marca-600 underline-offset-4 hover:text-marca-700 hover:underline',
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
  'mt-1.5 block w-full rounded-xl border-0 bg-white/80 px-3.5 py-2.5 text-tinta ' +
  'ring-1 ring-inset ring-tinta/10 transition placeholder:text-suave ' +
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
    o.ayuda ? h('p', { id: `ayuda-${o.nombre}`, class: 'mt-1.5 text-xs font-medium text-suave' }, o.ayuda) : null,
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
  error: { clase: 'bg-rose-50/90 text-rose-800 ring-rose-200', icono: 'alerta' },
  exito: { clase: 'bg-emerald-50/90 text-emerald-800 ring-emerald-200', icono: 'checkCirculo' },
  info: { clase: 'bg-marca-50/90 text-marca-800 ring-marca-200', icono: 'info' },
  aviso: { clase: 'bg-orange-50/90 text-orange-900 ring-orange-200', icono: 'alerta' },
};

export function alerta(tipo: TipoAviso, mensaje: string): HTMLDivElement {
  const { clase, icono: nombreIcono } = AVISOS[tipo];
  return h(
    'div',
    { role: tipo === 'error' ? 'alert' : 'status', class: `flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold ring-1 ${clase}` },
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
      class: 'pointer-events-auto flex animate-entrar items-start gap-3 rounded-2xl bg-tinta/95 px-4 py-3.5 text-sm font-semibold text-white shadow-elevada backdrop-blur',
      'data-testid': 'toast',
      role: 'status',
    },
    icono(tipo === 'error' ? 'alerta' : tipo === 'exito' ? 'checkCirculo' : 'info', `mt-px h-4 w-4 ${tipo === 'error' ? 'text-rose-300' : tipo === 'aviso' ? 'text-orange-300' : 'text-emerald-300'}`),
    h('span', {}, mensaje),
  );
  zona.append(aviso);
  window.setTimeout(() => aviso.remove(), 4000);
}

// --- Bloques visuales ---

export function tarjeta(hijos: Hijo[], extra = '', atributos: Record<string, ValorAtributo> = {}): HTMLElement {
  return h('article', { ...atributos, class: `cristal relative rounded-[22px] p-5 ${extra}`.trim() }, hijos);
}

export function insigniaEstado(estado: Estado): HTMLSpanElement {
  const { texto, clase } = infoEstado(estado);
  return h(
    'span',
    {
      class: `inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold ${clase}`,
      'data-estado': estado,
    },
    texto,
  );
}

/** Icono de la categoría: baldosa blanca elevada con el icono en violeta. */
export function iconoCategoria(categoria: string, grande = false): HTMLSpanElement {
  const estilo = estiloCategoria(categoria);
  return h(
    'span',
    {
      class: `grid shrink-0 place-items-center rounded-[14px] bg-white text-marca-500 shadow-[0_4px_10px_-4px_rgb(60_40_120/0.25)] ${grande ? 'h-14 w-14' : 'h-11 w-11'}`,
      title: categoria,
    },
    icono(estilo.icono, grande ? 'h-6 w-6' : 'h-5 w-5'),
  );
}

export function chip(texto: string): HTMLSpanElement {
  return h('span', { class: 'inline-flex rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold text-marca-700 ring-1 ring-inset ring-marca-100' }, texto);
}

/** Línea de metadato con icono: "📍 Biblioteca". */
export function metadato(nombreIcono: NombreIcono, ...contenido: Hijo[]): HTMLSpanElement {
  return h('span', { class: 'inline-flex items-center gap-1.5 text-[13px] font-semibold text-suave' }, icono(nombreIcono, 'h-4 w-4 text-marca-400'), ...contenido);
}

export function vacio(mensaje: string, accion?: Node, nombreIcono: NombreIcono = 'caja'): HTMLDivElement {
  return h(
    'div',
    { class: 'cristal flex flex-col items-center rounded-[22px] px-6 py-12 text-center', 'data-testid': 'vacio' },
    h('span', { class: 'grid h-14 w-14 place-items-center rounded-2xl bg-linear-135 from-[#6cc6ff] to-marca-500 text-white shadow-boton' }, icono(nombreIcono, 'h-6 w-6')),
    h('p', { class: 'mt-4 max-w-sm text-lg font-bold leading-snug text-tinta' }, mensaje),
    accion ? h('div', { class: 'mt-5' }, accion) : null,
  );
}

export function dato(etiqueta: string, valor: Hijo | Hijo[]): HTMLDivElement {
  return h(
    'div',
    { class: 'rounded-2xl bg-white/60 px-3.5 py-2.5 ring-1 ring-inset ring-white' },
    h('dt', { class: 'text-xs font-semibold text-suave' }, etiqueta),
    h('dd', { class: 'mt-0.5 text-sm font-bold text-tinta' }, valor),
  );
}

export type Tono = 'marca' | 'ambar' | 'cielo' | 'rosa' | 'piedra';

// Cada cifra lleva una "bola" con su degradado, como en la maqueta Aurora.
const TONOS: Record<Tono, string> = {
  ambar: 'from-[#ffb86b] to-[#ff7eb3]',
  cielo: 'from-[#6cc6ff] to-[#7a6cff]',
  marca: 'from-[#5ee0a0] to-[#2bb5a6]',
  rosa: 'from-[#ff8a9a] to-[#e0569b]',
  piedra: 'from-slate-400 to-slate-500',
};

/** Cifra destacada en una tarjeta de cristal con icono en degradado. */
export function estadistica(
  nombreIcono: NombreIcono,
  valor: number | string,
  etiqueta: string,
  tono: Tono = 'marca',
  nota?: string,
): HTMLElement {
  return h(
    'div',
    { class: 'cristal flex items-center gap-3.5 rounded-[20px] px-4 py-4 sm:px-5', 'data-testid': 'estadistica' },
    h('span', { class: `grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-linear-135 text-white sm:h-12 sm:w-12 ${TONOS[tono]}`, 'aria-hidden': 'true' }, icono(nombreIcono, 'h-5 w-5')),
    h(
      'div',
      { class: 'min-w-0' },
      h('p', { class: 'text-[28px] font-extrabold leading-none tracking-tight text-tinta' }, String(valor)),
      h('p', { class: 'mt-1 text-[13px] font-semibold leading-snug text-suave' }, etiqueta),
      nota ? h('p', { class: 'mt-0.5 text-xs font-medium text-suave' }, nota) : null,
    ),
  );
}

/** Fila de cifras: tres tarjetas en escritorio, una debajo de otra en móvil. */
export function rejillaEstadisticas(...tarjetas: HTMLElement[]): HTMLDivElement {
  return h('div', { class: 'mt-7 grid gap-3 sm:grid-cols-3 sm:gap-3.5' }, tarjetas);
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
 * Página con saludo en violeta, título grande en negrita, entradilla y
 * acciones a la derecha.
 */
export function pagina(cabecera: CabeceraPagina, ...contenido: Hijo[]): HTMLElement {
  const principal = h(
    'header',
    { class: 'flex flex-col gap-5 md:flex-row md:items-end md:justify-between' },
    h(
      'div',
      { class: 'max-w-2xl' },
      cabecera.antetitulo
        ? h('p', { class: 'mb-1 inline-flex items-center gap-1.5 font-semibold text-marca-600' }, cabecera.antetitulo, h('span', { 'aria-hidden': 'true' }, '✦'))
        : null,
      h('h1', { class: 'text-[34px] font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-[42px]' }, cabecera.titulo),
      cabecera.subtitulo ? h('p', { class: 'mt-3 text-base font-medium leading-relaxed text-suave' }, cabecera.subtitulo) : null,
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

/**
 * Encabezado solo para lectores de pantalla: da estructura (h1 → h2 → h3) a los
 * listados de tarjetas que no tienen un título visible encima.
 */
export function tituloOculto(texto: string): HTMLHeadingElement {
  return h('h2', { class: 'sr-only' }, texto);
}

/** Título de sección dentro de una página. */
export function seccion(titulo: string, extra?: Hijo): HTMLElement {
  return h(
    'div',
    { class: 'flex items-end justify-between gap-3' },
    h('h2', { class: 'text-xl font-extrabold tracking-tight' }, titulo),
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
    class: 'cristal flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl p-1',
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
              'inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ' +
              (seleccionada ? 'bg-white text-tinta shadow-[0_2px_10px_-2px_rgb(60_40_120/0.25)]' : 'text-suave hover:bg-white/60 hover:text-tinta'),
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
                    'rounded-full px-2 py-px text-xs font-bold ' +
                    (seleccionada ? 'bg-marca-600 text-white' : 'bg-marca-100/80 text-marca-700'),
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
