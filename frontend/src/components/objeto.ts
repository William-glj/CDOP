// Tarjeta común para objetos (pérdidas y hallazgos): cristal con foto, icono y estado.
import type { Estado } from '../types/entities';
import { fotoObjeto } from './foto';
import { estiloCategoria, icono } from './iconos';
import { h, iconoCategoria, insigniaEstado, tarjeta } from './ui';
import type { Hijo, ValorAtributo } from './ui';

// La foto va dentro de la tarjeta de cristal con un margen de 12 px y esquinas redondeadas.
const CLASE_FOTO = '-mx-2 -mt-2 mb-4 aspect-[4/3] w-[calc(100%+1rem)] rounded-2xl';

function sinFoto(categoria: string): HTMLElement {
  return h(
    'div',
    {
      class: `${CLASE_FOTO} flex flex-col items-center justify-center gap-2 bg-linear-135 from-white/70 to-marca-100/70 text-marca-300 ring-1 ring-inset ring-white`,
      'data-testid': 'sin-foto',
    },
    icono(estiloCategoria(categoria).icono, 'h-12 w-12'),
    h('span', { class: 'text-xs font-bold text-marca-400' }, 'Sin foto'),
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
      // Si la vista admite fotos pero el objeto no tiene, un hueco con el icono
      // mantiene la rejilla alineada.
      'imagen' in o ? (fotoObjeto(o.imagen, o.titulo, CLASE_FOTO) ?? sinFoto(o.categoria)) : null,
      h('div', { class: 'flex items-center justify-between gap-2' }, iconoCategoria(o.categoria), insigniaEstado(o.estado)),
      h('p', { class: 'mt-3 text-xs font-bold text-marca-600' }, o.categoria),
      h('h3', { class: 'mt-0.5 text-[17px] font-extrabold leading-snug tracking-tight' }, o.titulo),
      o.metadatos?.length ? h('div', { class: 'mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5' }, o.metadatos) : null,
      ...(o.cuerpo ?? []),
      // Separador flexible: empuja el pie al fondo para alinear tarjetas de distinta altura.
      o.pie?.length ? h('div', { class: 'min-h-4 flex-1', 'aria-hidden': 'true' }) : null,
      o.pie?.length ? h('div', { class: 'flex flex-wrap items-center gap-2' }, o.pie) : null,
    ],
    'flex flex-col transition duration-200 hover:-translate-y-0.5 hover:shadow-elevada',
    o.atributos,
  );
}
