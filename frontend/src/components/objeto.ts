// Tarjeta común para objetos (pérdidas y hallazgos): ficha con borde fino.
import type { Estado } from '../types/entities';
import { fotoObjeto } from './foto';
import { estiloCategoria, icono } from './iconos';
import { h, iconoCategoria, insigniaEstado, tarjeta } from './ui';
import type { Hijo, ValorAtributo } from './ui';

const CLASE_FOTO =
  '-mx-5 -mt-5 mb-4 aspect-[4/3] w-[calc(100%+2.5rem)] rounded-t-[7px] border-b border-linea sm:-mx-6 sm:-mt-6 sm:w-[calc(100%+3rem)]';

function sinFoto(categoria: string): HTMLElement {
  return h(
    'div',
    { class: `${CLASE_FOTO} flex flex-col items-center justify-center gap-2 bg-marca-50 text-marca-300`, 'data-testid': 'sin-foto' },
    icono(estiloCategoria(categoria).icono, 'h-12 w-12'),
    h('span', { class: 'text-xs font-semibold text-marca-400' }, 'Sin foto'),
  );
}

export function tarjetaObjeto(o: {
  categoria: string;
  titulo: string;
  estado: Estado;
  /** Foto del objeto (data URL o ruta de ejemplo). */
  imagen?: string | null;
  metadatos?: Hijo[];
  cuerpo?: Hijo[];
  pie?: Hijo[];
  atributos?: Record<string, ValorAtributo>;
}): HTMLElement {
  return tarjeta(
    [
      // Foto a sangre en la parte superior de la ficha. Si la vista admite fotos
      // pero el objeto no tiene, un hueco con el icono mantiene la rejilla alineada.
      'imagen' in o ? (fotoObjeto(o.imagen, o.titulo, CLASE_FOTO) ?? sinFoto(o.categoria)) : null,
      h(
        'div',
        { class: 'flex items-start gap-3' },
        iconoCategoria(o.categoria),
        h(
          'div',
          { class: 'min-w-0 flex-1' },
          h(
            'div',
            { class: 'flex items-center justify-between gap-2' },
            h('p', { class: 'text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800' }, o.categoria),
            insigniaEstado(o.estado),
          ),
          h('h3', { class: 'mt-1 text-xl font-semibold leading-tight text-marca-800' }, o.titulo),
        ),
      ),
      o.metadatos?.length ? h('div', { class: 'mt-3 flex flex-wrap gap-x-4 gap-y-1.5' }, o.metadatos) : null,
      ...(o.cuerpo ?? []),
      // Separador flexible: empuja el pie al fondo para alinear tarjetas de distinta altura.
      o.pie?.length ? h('div', { class: 'min-h-4 flex-1', 'aria-hidden': 'true' }) : null,
      o.pie?.length ? h('div', { class: 'flex flex-wrap items-center gap-2 border-t border-linea pt-4' }, o.pie) : null,
    ],
    'flex flex-col transition-colors duration-200 hover:border-marca-300',
    o.atributos,
  );
}
