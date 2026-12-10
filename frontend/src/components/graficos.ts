// Gráficos del panel de estadísticas, en HTML y CSS nativos (sin librerías ni
// innerHTML). Paleta validada contra la superficie de las tarjetas (#fcfbfd):
// violeta y aguamarina superan las comprobaciones de daltonismo; como la
// aguamarina y el naranja quedan por debajo de 3:1, cada gráfico lleva leyenda,
// tooltip y una vista en tabla con todos los valores.
import { h, tarjeta } from './ui';
import type { Hijo } from './ui';

export const COLORES = {
  /** Serie principal (encontrados / en custodia): violeta de la marca. */
  violeta: '#5b4ee8',
  /** Devueltos / entregados. */
  aguamarina: '#00a888',
  /** Reservados. */
  naranja: '#f47230',
} as const;

const TINTA = '#1d1b3a';

export interface Serie {
  nombre: string;
  color: string;
  valores: number[];
}

// --- Tooltip compartido ---

interface FilaTooltip {
  color: string;
  valor: string;
  nombre: string;
}

interface Tooltip {
  elemento: HTMLDivElement;
  mostrar: (titulo: string, filas: FilaTooltip[], x: number, y: number) => void;
  ocultar: () => void;
}

function crearTooltip(): Tooltip {
  const elemento = h('div', {
    class:
      'pointer-events-none absolute z-20 hidden min-w-36 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-xl ' +
      'bg-tinta/95 px-3 py-2 text-left text-white shadow-elevada',
    role: 'presentation',
    'data-testid': 'tooltip',
  });
  return {
    elemento,
    mostrar(titulo, filas, x, y) {
      elemento.replaceChildren(
        h('p', { class: 'mb-1 text-[11px] font-semibold text-white/70' }, titulo),
        ...filas.map((fila) =>
          h(
            'p',
            { class: 'flex items-center gap-2 text-xs' },
            // Clave de línea (no un cuadrado): identifica la serie sin ser "dato".
            h('span', { class: 'h-0.5 w-3 rounded-full', style: `background:${fila.color}`, 'aria-hidden': 'true' }),
            h('strong', { class: 'font-extrabold tabular-nums' }, fila.valor),
            h('span', { class: 'text-white/75' }, fila.nombre),
          ),
        ),
      );
      elemento.classList.remove('hidden');
      // Centrado sobre el punto, pero sin salirse de la tarjeta por los lados.
      const mitad = elemento.offsetWidth / 2;
      const ancho = elemento.parentElement?.clientWidth ?? 0;
      elemento.style.left = `${ancho > 2 * mitad ? Math.min(Math.max(x, mitad), ancho - mitad) : x}px`;
      elemento.style.top = `${y}px`;
    },
    ocultar() {
      elemento.classList.add('hidden');
    },
  };
}

/** Engancha el tooltip a un elemento: con el ratón sigue al puntero; con el teclado, sobre la marca. */
function conTooltip(
  marca: HTMLElement,
  contenedor: HTMLElement,
  tooltip: Tooltip,
  contenido: () => [string, FilaTooltip[]],
): void {
  const pintar = (x: number, y: number): void => {
    const [titulo, filas] = contenido();
    tooltip.mostrar(titulo, filas, x, y);
  };
  marca.addEventListener('pointermove', (evento) => {
    const caja = contenedor.getBoundingClientRect();
    pintar(evento.clientX - caja.left, evento.clientY - caja.top);
  });
  marca.addEventListener('focus', () => {
    const caja = contenedor.getBoundingClientRect();
    const propia = marca.getBoundingClientRect();
    pintar(propia.left - caja.left + propia.width / 2, propia.top - caja.top + 8);
  });
  marca.addEventListener('pointerleave', tooltip.ocultar);
  marca.addEventListener('blur', tooltip.ocultar);
}

// --- Piezas comunes ---

/** Leyenda: una muestra del color junto al nombre (el texto nunca va en color). */
export function leyenda(series: Array<{ nombre: string; color: string }>): HTMLElement {
  return h(
    'ul',
    { class: 'flex flex-wrap gap-x-4 gap-y-1', 'aria-label': 'Leyenda' },
    series.map((serie) =>
      h(
        'li',
        { class: 'inline-flex items-center gap-1.5 text-xs font-semibold text-suave' },
        h('span', { class: 'h-2.5 w-2.5 rounded-[3px]', style: `background:${serie.color}`, 'aria-hidden': 'true' }),
        serie.nombre,
      ),
    ),
  );
}

/** Vista en tabla con todos los valores (accesible y sin depender del color). */
export function tablaDatos(titulo: string, cabeceras: string[], filas: Array<Array<string | number>>): HTMLDetailsElement {
  return h(
    'details',
    { class: 'mt-4 text-sm', 'data-testid': 'tabla-datos' },
    h('summary', { class: 'w-fit cursor-pointer rounded-lg text-sm font-semibold text-marca-600 hover:text-marca-700' }, 'Ver los datos en tabla'),
    // Si la tabla no cabe, este contenedor se desplaza en horizontal: con tabindex
    // también se puede desplazar con el teclado (WCAG 2.1.1) y, como región con
    // nombre, el lector de pantalla anuncia qué contiene.
    h(
      'div',
      { class: 'mt-3 overflow-x-auto rounded-lg', tabindex: '0', role: 'region', 'aria-label': titulo },
      h(
        'table',
        { class: 'w-full min-w-max text-left text-sm' },
        h('caption', { class: 'sr-only' }, titulo),
        h('thead', {}, h('tr', { class: 'text-xs text-suave' }, cabeceras.map((c, i) => h('th', { scope: 'col', class: `pb-2 pr-4 font-semibold ${i > 0 ? 'text-right' : ''}` }, c)))),
        h(
          'tbody',
          {},
          filas.map((fila) =>
            h(
              'tr',
              { class: 'border-t border-linea' },
              fila.map((celda, i) =>
                i === 0
                  ? h('th', { scope: 'row', class: 'py-1.5 pr-4 font-semibold text-tinta' }, String(celda))
                  : h('td', { class: 'py-1.5 pr-4 text-right font-medium tabular-nums text-tinta' }, String(celda)),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

/** Tarjeta con título (h2) y entradilla para cada gráfico. */
export function tarjetaGrafico(titulo: string, entradilla: string, ...contenido: Hijo[]): HTMLElement {
  return tarjeta(
    [
      h('h2', { class: 'text-lg font-extrabold tracking-tight text-tinta' }, titulo),
      h('p', { class: 'mt-0.5 text-sm font-medium text-suave' }, entradilla),
      h('div', { class: 'mt-5' }, contenido),
    ],
    'min-w-0',
    { 'data-testid': 'tarjeta-grafico' },
  );
}

/** Marcas "limpias" para el eje: 0, paso, 2·paso… hasta cubrir el máximo. */
export function marcasEje(maximo: number): number[] {
  const paso = maximo <= 5 ? 1 : maximo <= 10 ? 2 : Math.ceil(maximo / 25) * 5;
  const tope = Math.max(paso, Math.ceil(maximo / paso) * paso);
  const marcas: number[] = [];
  for (let valor = 0; valor <= tope; valor += paso) marcas.push(valor);
  return marcas;
}

const plural = (n: number, singular: string, pluralTexto: string): string => `${n} ${n === 1 ? singular : pluralTexto}`;

// --- Columnas agrupadas (evolución por semanas) ---

export function columnasAgrupadas(opciones: {
  descripcion: string;
  categorias: Array<{ etiqueta: string; rango: string }>;
  series: Serie[];
}): HTMLElement {
  const { categorias, series } = opciones;
  const maximo = Math.max(1, ...series.flatMap((s) => s.valores));
  const marcas = marcasEje(maximo);
  const tope = marcas[marcas.length - 1];
  const contenedor = h('div', { class: 'relative', 'data-testid': 'grafico-columnas' });
  const tooltip = crearTooltip();

  const rejilla = marcas.map((valor) =>
    h(
      'div',
      { class: 'absolute inset-x-0 flex items-center', style: `bottom:${(valor / tope) * 100}%`, 'aria-hidden': 'true' },
      h('span', { class: 'absolute -left-1 w-6 -translate-x-full text-right text-[11px] font-semibold tabular-nums text-suave' }, String(valor)),
      h('span', { class: `w-full ${valor === 0 ? 'h-px bg-tinta/25' : 'h-px bg-linea'}` }),
    ),
  );

  const grupos = categorias.map((categoria, i) => {
    const resumen = series.map((s) => `${plural(s.valores[i] ?? 0, 'objeto', 'objetos')} ${s.nombre.toLowerCase()}`).join(', ');
    const grupo = h(
      'div',
      {
        class: 'group flex h-full flex-1 items-end justify-center gap-[2px] rounded-lg px-0.5 outline-offset-0 hover:bg-marca-100/40 focus-visible:bg-marca-100/40 sm:px-1.5',
        role: 'listitem',
        tabindex: '0',
        'aria-label': `Semana ${categoria.rango}: ${resumen}`,
        'data-testid': 'grupo-columnas',
      },
      series.map((serie) => {
        const valor = serie.valores[i] ?? 0;
        return h('span', {
          class: 'block w-full max-w-[18px] rounded-t-[4px] transition-[filter] group-hover:brightness-110',
          style: `height:${(valor / tope) * 100}%;background:${serie.color}`,
          'aria-hidden': 'true',
          'data-valor': String(valor),
        });
      }),
    );
    conTooltip(grupo, contenedor, tooltip, () => [
      `Semana ${categoria.rango}`,
      series.map((s) => ({ color: s.color, valor: String(s.valores[i] ?? 0), nombre: s.nombre })),
    ]);
    return grupo;
  });

  contenedor.append(
    leyenda(series),
    h(
      'div',
      { class: 'mt-4 pl-8' },
      h(
        'div',
        { class: 'relative h-48' },
        ...rejilla,
        h('div', { class: 'absolute inset-0 flex items-end', role: 'list', 'aria-label': opciones.descripcion }, grupos),
      ),
      h(
        'div',
        { class: 'mt-2 flex', 'aria-hidden': 'true' },
        // En pantallas estrechas se rotula una semana de cada dos (siempre la actual).
        categorias.map((c, i) =>
          h(
            'span',
            { class: `flex-1 whitespace-nowrap text-center text-[11px] font-semibold text-suave ${(categorias.length - 1 - i) % 2 === 1 ? 'max-sm:invisible' : ''}` },
            c.etiqueta,
          ),
        ),
      ),
    ),
    tooltip.elemento,
    tablaDatos(
      opciones.descripcion,
      ['Semana', ...series.map((s) => s.nombre)],
      categorias.map((c, i) => [c.rango, ...series.map((s) => s.valores[i] ?? 0)]),
    ),
  );
  return contenedor;
}

// --- Barras horizontales ordenadas (categoría, zona) ---

export function barrasRanking(opciones: {
  descripcion: string;
  filas: Array<{ etiqueta: string; valor: number }>;
  color?: string;
  unidad?: [string, string];
}): HTMLElement {
  const color = opciones.color ?? COLORES.violeta;
  const [singular, pluralTexto] = opciones.unidad ?? ['objeto', 'objetos'];
  const total = opciones.filas.reduce((suma, f) => suma + f.valor, 0);
  const maximo = Math.max(1, ...opciones.filas.map((f) => f.valor));
  const contenedor = h('div', { class: 'relative', 'data-testid': 'grafico-ranking' });
  const tooltip = crearTooltip();

  const lista = h(
    'ol',
    { class: 'space-y-2.5', 'aria-label': opciones.descripcion },
    opciones.filas.map((fila) => {
      const porcentaje = total === 0 ? 0 : Math.round((fila.valor / total) * 100);
      const elemento = h(
        'li',
        { class: 'grid grid-cols-[minmax(0,8.5rem)_1fr] items-center gap-3 rounded-lg', 'data-testid': 'fila-ranking' },
        h('span', { class: 'truncate text-sm font-semibold text-tinta', title: fila.etiqueta }, fila.etiqueta),
        h(
          'span',
          { class: 'flex items-center gap-2' },
          h('span', {
            class: 'block h-3 rounded-r-[4px]',
            style: `width:calc((100% - 2.5rem) * ${fila.valor / maximo});min-width:${fila.valor > 0 ? 3 : 0}px;background:${color}`,
            'aria-hidden': 'true',
          }),
          h('span', { class: 'text-sm font-bold tabular-nums text-tinta' }, String(fila.valor)),
        ),
      );
      conTooltip(elemento, contenedor, tooltip, () => [
        fila.etiqueta,
        [{ color, valor: plural(fila.valor, singular, pluralTexto), nombre: `${porcentaje} % del total` }],
      ]);
      return elemento;
    }),
  );

  contenedor.append(
    lista,
    tooltip.elemento,
    tablaDatos(
      opciones.descripcion,
      ['Nombre', 'Objetos', '% del total'],
      opciones.filas.map((f) => [f.etiqueta, f.valor, `${total === 0 ? 0 : Math.round((f.valor / total) * 100)} %`]),
    ),
  );
  return contenedor;
}

// --- Barra segmentada (reparto de un total) ---

export interface Parte {
  nombre: string;
  valor: number;
  color: string;
  /** Color del texto dentro del bloque: blanco sobre violeta, tinta sobre colores claros. */
  texto: 'blanco' | 'tinta';
}

export function barraSegmentada(opciones: { descripcion: string; partes: Parte[] }): HTMLElement {
  const total = opciones.partes.reduce((suma, p) => suma + p.valor, 0);
  const contenedor = h('div', { class: 'relative', 'data-testid': 'grafico-segmentado' });
  const tooltip = crearTooltip();
  const visibles = opciones.partes.filter((p) => p.valor > 0);
  const porcentaje = (valor: number): number => (total === 0 ? 0 : Math.round((valor / total) * 100));

  const bloques = visibles.map((parte) => {
    const etiqueta = h('span', { class: 'whitespace-nowrap text-xs font-extrabold tabular-nums' }, `${porcentaje(parte.valor)} %`);
    const bloque = h(
      'div',
      {
        class: 'flex h-7 min-w-0 items-center overflow-hidden rounded-[4px] px-2 outline-offset-2',
        style: `flex:${parte.valor} 1 0%;background:${parte.color};color:${parte.texto === 'blanco' ? '#ffffff' : TINTA}`,
        role: 'listitem',
        tabindex: '0',
        'aria-label': `${parte.nombre}: ${parte.valor} (${porcentaje(parte.valor)} %)`,
        'data-testid': 'bloque',
      },
      etiqueta,
    );
    conTooltip(bloque, contenedor, tooltip, () => [
      parte.nombre,
      [{ color: parte.color, valor: String(parte.valor), nombre: `${porcentaje(parte.valor)} % del total` }],
    ]);
    return { bloque, etiqueta };
  });

  const barra = h('div', { class: 'flex gap-[2px]', role: 'list', 'aria-label': opciones.descripcion }, bloques.map((b) => b.bloque));

  // La cifra solo se imprime si cabe con holgura; si no, queda en el tooltip y la tabla.
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      for (const { bloque, etiqueta } of bloques) {
        etiqueta.style.visibility = 'visible';
        if (etiqueta.scrollWidth + 12 > bloque.clientWidth) etiqueta.style.visibility = 'hidden';
      }
    }).observe(barra);
  }

  contenedor.append(
    barra,
    h('div', { class: 'mt-3' }, leyenda(opciones.partes)),
    tooltip.elemento,
    tablaDatos(
      opciones.descripcion,
      ['Estado', 'Objetos', '% del total'],
      opciones.partes.map((p) => [p.nombre, p.valor, `${porcentaje(p.valor)} %`]),
    ),
  );
  return contenedor;
}

// --- Lista de medidores (una proporción por fila) ---

export function listaMedidores(opciones: {
  descripcion: string;
  filas: Array<{ nombre: string; porcentaje: number; detalle: string; nota?: string }>;
}): HTMLElement {
  return h(
    'ul',
    { class: 'space-y-4', 'aria-label': opciones.descripcion, 'data-testid': 'lista-medidores' },
    opciones.filas.map((fila) =>
      h(
        'li',
        { class: 'grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-1.5 sm:grid-cols-[minmax(0,12rem)_1fr_auto] sm:items-center' },
        h(
          'div',
          { class: 'min-w-0' },
          h('p', { class: 'truncate text-sm font-bold text-tinta' }, fila.nombre),
          h('p', { class: 'text-xs font-medium text-suave' }, fila.detalle, fila.nota ? ` · ${fila.nota}` : ''),
        ),
        h(
          'div',
          {
            class: 'order-3 col-span-2 h-2 overflow-hidden rounded-full bg-marca-100 sm:order-none sm:col-span-1',
            role: 'meter',
            'aria-valuemin': '0',
            'aria-valuemax': '100',
            'aria-valuenow': String(fila.porcentaje),
            'aria-label': `${fila.nombre}: ${fila.porcentaje} % devuelto`,
          },
          h('div', { class: 'h-full rounded-full', style: `width:${fila.porcentaje}%;background:${COLORES.violeta}` }),
        ),
        h('p', { class: 'text-right text-lg font-extrabold tabular-nums text-tinta' }, `${fila.porcentaje} %`),
      ),
    ),
  );
}
