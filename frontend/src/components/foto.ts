// Fotos de los objetos: selector con vista previa (formularios), miniatura y
// ampliación a pantalla completa con un <dialog> nativo.
import { esImagenSegura, reducirImagen } from '../utils/imagen';
import { icono } from './iconos';
import { h } from './ui';

/** Abre la foto a pantalla completa. Se cierra con Esc, con el botón o pulsando fuera. */
export function ampliarFoto(src: string, alt: string): void {
  const dialogo = h(
    'dialog',
    {
      class:
        'm-auto max-h-[92vh] max-w-[min(92vw,1100px)] overflow-visible rounded-3xl bg-transparent p-0 backdrop:bg-marca-950/70 backdrop:backdrop-blur-sm',
      'aria-label': alt,
    },
    h('img', { src, alt, class: 'max-h-[86vh] w-auto rounded-3xl object-contain shadow-elevada' }),
    h(
      'button',
      {
        type: 'button',
        class:
          'absolute -right-3 -top-3 grid h-11 w-11 place-items-center rounded-full bg-white text-tinta shadow-elevada ring-1 ring-tinta/10 hover:bg-papel',
        'aria-label': 'Cerrar foto',
        onclick: () => dialogo.close(),
      },
      icono('cerrar', 'h-5 w-5'),
    ),
  );
  dialogo.addEventListener('click', (evento) => {
    if (evento.target === dialogo) dialogo.close();
  });
  dialogo.addEventListener('close', () => dialogo.remove());
  document.body.append(dialogo);
  if (typeof dialogo.showModal === 'function') dialogo.showModal();
}

/**
 * Foto del objeto. Es un botón que la amplía; devuelve null si no hay foto o si
 * su origen no es seguro.
 */
export function fotoObjeto(src: string | null | undefined, alt: string, clase = ''): HTMLButtonElement | null {
  if (!esImagenSegura(src)) return null;
  return h(
    'button',
    {
      type: 'button',
      class: `group relative block overflow-hidden bg-marca-50 ${clase}`,
      'aria-label': `Ampliar foto: ${alt}`,
      'data-testid': 'foto-objeto',
      onclick: () => ampliarFoto(src, alt),
    },
    h('img', {
      src,
      alt,
      loading: 'lazy',
      decoding: 'async',
      class: 'h-full w-full object-cover transition duration-300 motion-safe:group-hover:scale-[1.03]',
    }),
    h(
      'span',
      {
        class:
          'absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-marca-700 opacity-0 shadow transition group-hover:opacity-100 group-focus-visible:opacity-100',
        'aria-hidden': 'true',
      },
      icono('ampliar', 'h-4 w-4'),
    ),
  );
}

export interface SelectorImagen {
  elemento: HTMLElement;
  /** Foto elegida (data URL o la foto inicial), o null si no hay. */
  valor: () => string | null;
  /** true mientras se reduce una foto recién elegida. */
  procesando: () => boolean;
}

/**
 * Campo de formulario para añadir una foto: se puede pulsar para elegirla
 * (en el móvil abre la cámara o la galería) o arrastrarla encima.
 */
export function selectorImagen(opciones: { etiqueta: string; ayuda?: string; inicial?: string | null }): SelectorImagen {
  let actual: string | null = esImagenSegura(opciones.inicial) ? opciones.inicial : null;
  let ocupado = false;
  const id = `foto-${Math.random().toString(36).slice(2, 8)}`;

  const entrada = h('input', {
    id,
    type: 'file',
    accept: 'image/jpeg,image/png,image/webp',
    class: 'sr-only',
    'aria-describedby': `${id}-ayuda ${id}-error`,
    'data-testid': 'input-imagen',
  });
  const error = h('p', { id: `${id}-error`, class: 'mt-1.5 hidden text-sm font-medium text-rose-600', role: 'alert' });
  const zona = h('div');

  const mostrarError = (mensaje: string | null): void => {
    error.textContent = mensaje ?? '';
    error.classList.toggle('hidden', !mensaje);
  };

  const pintar = (): void => {
    if (ocupado) {
      zona.replaceChildren(
        h(
          'div',
          { class: 'flex min-h-36 items-center justify-center gap-2 rounded-2xl border border-dashed border-marca-300 bg-white/60 text-sm font-bold text-marca-700', role: 'status' },
          h('span', { class: 'h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent', 'aria-hidden': 'true' }),
          'Preparando la foto…',
        ),
      );
      return;
    }
    if (actual) {
      zona.replaceChildren(
        h(
          'div',
          { class: 'flex flex-wrap items-end gap-4' },
          h('img', {
            src: actual,
            alt: 'Vista previa de la foto',
            class: 'h-36 w-48 rounded-2xl object-cover shadow-cristal',
            'data-testid': 'vista-previa-imagen',
          }),
          h(
            'div',
            { class: 'flex flex-wrap gap-2' },
            h(
              'label',
              {
                for: id,
                class:
                  'inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[14px] bg-white/75 px-4 py-2 text-sm font-bold text-tinta ring-1 ring-inset ring-tinta/10 hover:bg-white',
              },
              icono('camara', 'h-4 w-4'),
              'Cambiar foto',
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'inline-flex min-h-10 items-center gap-2 rounded-[14px] px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50',
                'data-testid': 'quitar-imagen',
                onclick: () => {
                  actual = null;
                  entrada.value = '';
                  pintar();
                },
              },
              icono('cerrar', 'h-4 w-4'),
              'Quitar',
            ),
          ),
        ),
      );
      return;
    }
    zona.replaceChildren(
      h(
        'label',
        {
          for: id,
          class:
            'flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-marca-300 bg-white/60 px-4 py-6 text-center transition-colors hover:border-marca-500 hover:bg-marca-50 data-[arrastrando=true]:border-marca-600 data-[arrastrando=true]:bg-marca-50',
          'data-zona-soltar': 'true',
        },
        h('span', { class: 'grid h-11 w-11 place-items-center rounded-[14px] bg-linear-135 from-[#ff7eb3] to-marca-500 text-white shadow-boton' }, icono('camara', 'h-5 w-5')),
        h('span', { class: 'text-sm font-bold text-tinta' }, 'Añadir una foto'),
        h('span', { class: 'text-xs text-suave' }, 'Pulsa para elegirla o arrástrala aquí · JPG, PNG o WebP'),
      ),
    );
  };

  const procesar = async (archivo: File | undefined): Promise<void> => {
    if (!archivo) return;
    mostrarError(null);
    ocupado = true;
    pintar();
    try {
      actual = await reducirImagen(archivo);
    } catch (e) {
      mostrarError(e instanceof Error ? e.message : 'No se ha podido cargar la foto.');
    } finally {
      ocupado = false;
      entrada.value = '';
      pintar();
    }
  };

  entrada.addEventListener('change', () => void procesar(entrada.files?.[0]));

  const elemento = h(
    'div',
    { 'data-testid': 'selector-imagen' },
    h('p', { class: 'block text-sm font-semibold text-tinta' }, opciones.etiqueta),
    opciones.ayuda ? h('p', { id: `${id}-ayuda`, class: 'mt-0.5 text-xs text-suave' }, opciones.ayuda) : null,
    // El foco del teclado llega al input oculto: se resalta su zona.
    h('div', { class: 'mt-2 rounded-2xl has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-marca-500' }, entrada, zona),
    error,
  );

  // Arrastrar y soltar una foto sobre la zona.
  elemento.addEventListener('dragover', (evento) => {
    evento.preventDefault();
    zona.querySelector('[data-zona-soltar]')?.setAttribute('data-arrastrando', 'true');
  });
  elemento.addEventListener('dragleave', () => zona.querySelector('[data-zona-soltar]')?.removeAttribute('data-arrastrando'));
  elemento.addEventListener('drop', (evento) => {
    evento.preventDefault();
    void procesar(evento.dataTransfer?.files[0]);
  });

  pintar();
  return { elemento, valor: () => actual, procesando: () => ocupado };
}
