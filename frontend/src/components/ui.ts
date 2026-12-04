// Componentes de interfaz reutilizables. Todos devuelven nodos del DOM nativos.
// El texto se inserta siempre como nodo de texto (nunca con innerHTML), así que
// los datos que escribe el usuario no pueden inyectar HTML (protección XSS).
import { ApiError } from '../core/apiClient';
import type { Estado } from '../types/entities';
import { infoEstado } from '../utils/formato';
import type { Errores } from '../utils/validacion';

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

export type Variante = 'primario' | 'secundario' | 'peligro' | 'exito' | 'fantasma';

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-indigo-600',
  secundario: 'bg-white text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50',
  peligro: 'bg-rose-600 text-white shadow-sm hover:bg-rose-500 focus-visible:outline-rose-600',
  exito: 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-500 focus-visible:outline-emerald-600',
  fantasma: 'text-slate-600 hover:bg-slate-100',
};

const BASE_BOTON =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

export function claseBoton(variante: Variante = 'primario', pequeno = false): string {
  return `${BASE_BOTON} ${pequeno ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'} ${VARIANTES[variante]}`;
}

export function boton(
  texto: string,
  opciones: {
    variante?: Variante;
    tipo?: 'button' | 'submit';
    alPulsar?: (evento: Event) => void;
    pequeno?: boolean;
    testid?: string;
  } = {},
): HTMLButtonElement {
  return h(
    'button',
    {
      type: opciones.tipo ?? 'button',
      class: claseBoton(opciones.variante, opciones.pequeno),
      'data-testid': opciones.testid,
      onclick: opciones.alPulsar,
    },
    texto,
  );
}

/** Enlace interno: el router intercepta el clic y navega sin recargar. */
export function enlace(texto: string, href: string, clase = 'font-medium text-indigo-600 hover:text-indigo-500'): HTMLAnchorElement {
  return h('a', { href, class: clase }, texto);
}

/** Desactiva el botón mientras dura la acción asíncrona. */
export async function conCarga<T>(btn: HTMLButtonElement, accion: () => Promise<T>): Promise<T> {
  const texto = btn.textContent;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = 'Procesando…';
  try {
    return await accion();
  } finally {
    btn.disabled = false;
    btn.removeAttribute('aria-busy');
    btn.textContent = texto;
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
  const btn = boton(texto, { variante, pequeno: true, testid });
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

const CLASE_CONTROL =
  'mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 text-slate-900 shadow-sm ' +
  'ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset ' +
  'focus:ring-indigo-600 aria-[invalid=true]:ring-rose-500 sm:text-sm';

export function campo(o: OpcionesCampo): HTMLDivElement {
  const id = `campo-${o.nombre}`;
  const comunes = {
    id,
    name: o.nombre,
    class: CLASE_CONTROL,
    'aria-describedby': `error-${o.nombre}`,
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
    h('label', { for: id, class: 'block text-sm font-medium text-slate-700' }, o.etiqueta),
    control,
    o.ayuda ? h('p', { class: 'mt-1 text-xs text-slate-500' }, o.ayuda) : null,
    h('p', { id: `error-${o.nombre}`, class: 'mt-1 hidden text-sm text-rose-600', 'data-error-de': o.nombre }),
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

// --- Bloques visuales ---

export type TipoAviso = 'error' | 'exito' | 'info' | 'aviso';

const AVISOS: Record<TipoAviso, string> = {
  error: 'bg-rose-50 text-rose-800 ring-rose-200',
  exito: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  info: 'bg-sky-50 text-sky-800 ring-sky-200',
  aviso: 'bg-amber-50 text-amber-800 ring-amber-200',
};

export function alerta(tipo: TipoAviso, mensaje: string): HTMLDivElement {
  return h(
    'div',
    { role: tipo === 'error' ? 'alert' : 'status', class: `rounded-lg px-4 py-3 text-sm ring-1 ${AVISOS[tipo]}` },
    mensaje,
  );
}

export function toast(mensaje: string, tipo: TipoAviso = 'exito'): void {
  let zona = document.getElementById('toasts');
  if (!zona) {
    zona = h('div', {
      id: 'toasts',
      class: 'pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2',
      'aria-live': 'polite',
    });
    document.body.append(zona);
  }
  const aviso = alerta(tipo, mensaje);
  aviso.classList.add('shadow-lg', 'pointer-events-auto');
  aviso.dataset.testid = 'toast';
  zona.append(aviso);
  window.setTimeout(() => aviso.remove(), 4000);
}

export function tarjeta(hijos: Hijo[], extra = '', atributos: Record<string, ValorAtributo> = {}): HTMLElement {
  return h(
    'article',
    { ...atributos, class: `rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 ${extra}`.trim() },
    hijos,
  );
}

export function insigniaEstado(estado: Estado): HTMLSpanElement {
  const { texto, clase } = infoEstado(estado);
  return h(
    'span',
    { class: `inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${clase}`, 'data-estado': estado },
    texto,
  );
}

export function chip(texto: string): HTMLSpanElement {
  return h('span', { class: 'inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700' }, texto);
}

export function vacio(mensaje: string, accion?: Node): HTMLDivElement {
  return h(
    'div',
    { class: 'rounded-xl border-2 border-dashed border-slate-200 p-8 text-center text-sm text-slate-500', 'data-testid': 'vacio' },
    h('p', {}, mensaje),
    accion ? h('div', { class: 'mt-4' }, accion) : null,
  );
}

export function dato(etiqueta: string, valor: Hijo | Hijo[]): HTMLDivElement {
  return h(
    'div',
    {},
    h('dt', { class: 'text-xs font-medium uppercase tracking-wide text-slate-500' }, etiqueta),
    h('dd', { class: 'mt-1 text-sm text-slate-800' }, valor),
  );
}

export function pagina(
  cabecera: { titulo: string; subtitulo?: string; acciones?: Node },
  ...contenido: Hijo[]
): HTMLElement {
  return h(
    'section',
    { class: 'space-y-6' },
    h(
      'header',
      { class: 'flex flex-wrap items-end justify-between gap-4' },
      h(
        'div',
        {},
        h('h1', { class: 'text-2xl font-bold tracking-tight text-slate-900' }, cabecera.titulo),
        cabecera.subtitulo ? h('p', { class: 'mt-1 text-sm text-slate-500' }, cabecera.subtitulo) : null,
      ),
      cabecera.acciones ?? null,
    ),
    ...contenido,
  );
}

/** Pestañas de filtro simples; llama a `alCambiar` con el valor elegido. */
export function pestanas<T extends string>(
  opciones: Array<{ valor: T; texto: string }>,
  activa: T,
  alCambiar: (valor: T) => void,
): HTMLDivElement {
  const contenedor = h('div', { class: 'flex flex-wrap gap-2', role: 'tablist' });
  const pintar = (actual: T): void => {
    contenedor.replaceChildren(
      ...opciones.map(({ valor, texto }) =>
        h(
          'button',
          {
            type: 'button',
            role: 'tab',
            'aria-selected': String(valor === actual),
            class:
              'rounded-full px-3 py-1 text-sm font-medium transition ' +
              (valor === actual ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'),
            onclick: () => {
              pintar(valor);
              alCambiar(valor);
            },
          },
          texto,
        ),
      ),
    );
  };
  pintar(activa);
  return contenedor;
}
