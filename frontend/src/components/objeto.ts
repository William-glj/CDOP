// Tarjeta común para objetos (pérdidas y hallazgos): ficha con borde fino.
import type { Estado } from '../types/entities';
import { h, iconoCategoria, insigniaEstado, tarjeta } from './ui';
import type { Hijo, ValorAtributo } from './ui';

export function tarjetaObjeto(o: {
  categoria: string;
  titulo: string;
  estado: Estado;
  metadatos?: Hijo[];
  cuerpo?: Hijo[];
  pie?: Hijo[];
  atributos?: Record<string, ValorAtributo>;
}): HTMLElement {
  return tarjeta(
    [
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
