// Iconos SVG en línea (trazo 1.75, 24x24). Se crean con createElementNS,
// sin innerHTML ni librerías externas.

const SVG_NS = 'http://www.w3.org/2000/svg';

// Cada icono es una lista de elementos SVG: [etiqueta, atributos].
type Forma = [string, Record<string, string>];

const ICONOS = {
  buscar: [['circle', { cx: '11', cy: '11', r: '7' }], ['path', { d: 'm20 20-3.5-3.5' }]],
  caja: [['path', { d: 'M21 8 12 3 3 8v8l9 5 9-5z' }], ['path', { d: 'm3 8 9 5 9-5' }], ['path', { d: 'M12 13v8' }]],
  etiqueta: [['path', { d: 'M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z' }], ['circle', { cx: '7.5', cy: '7.5', r: '1.5' }]],
  mano: [['path', { d: 'M18 11V6a2 2 0 0 0-4 0v1' }], ['path', { d: 'M14 10V4a2 2 0 0 0-4 0v2' }], ['path', { d: 'M10 10.5V6a2 2 0 0 0-4 0v8' }], ['path', { d: 'M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15' }]],
  portapapeles: [['rect', { x: '8', y: '2', width: '8', height: '4', rx: '1' }], ['path', { d: 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2' }], ['path', { d: 'm9 14 2 2 4-4' }]],
  candado: [['rect', { x: '3', y: '11', width: '18', height: '11', rx: '2' }], ['path', { d: 'M7 11V7a5 5 0 0 1 10 0v4' }]],
  salir: [['path', { d: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' }], ['path', { d: 'm16 17 5-5-5-5' }], ['path', { d: 'M21 12H9' }]],
  menu: [['path', { d: 'M4 6h16M4 12h16M4 18h16' }]],
  cerrar: [['path', { d: 'M18 6 6 18M6 6l12 12' }]],
  mas: [['path', { d: 'M12 5v14M5 12h14' }]],
  flecha: [['path', { d: 'M5 12h14' }], ['path', { d: 'm12 5 7 7-7 7' }]],
  atras: [['path', { d: 'M19 12H5' }], ['path', { d: 'm12 19-7-7 7-7' }]],
  check: [['path', { d: 'M20 6 9 17l-5-5' }]],
  checkCirculo: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'm9 12 2 2 4-4' }]],
  alerta: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M12 8v4M12 16h.01' }]],
  info: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M12 16v-4M12 8h.01' }]],
  ubicacion: [['path', { d: 'M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0' }], ['circle', { cx: '12', cy: '10', r: '3' }]],
  calendario: [['rect', { x: '3', y: '4', width: '18', height: '18', rx: '2' }], ['path', { d: 'M16 2v4M8 2v4M3 10h18' }]],
  reloj: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M12 6v6l4 2' }]],
  editar: [['path', { d: 'M12 20h9' }], ['path', { d: 'M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z' }]],
  papelera: [['path', { d: 'M3 6h18' }], ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }], ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }], ['path', { d: 'M10 11v6M14 11v6' }]],
  usuario: [['circle', { cx: '12', cy: '8', r: '4' }], ['path', { d: 'M4 21a8 8 0 0 1 16 0' }]],
  camara: [['path', { d: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z' }], ['circle', { cx: '12', cy: '13', r: '3' }]],
  ampliar: [['path', { d: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7' }]],
  chispa: [['path', { d: 'M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z' }]],
  grafico: [['path', { d: 'M3 3v16a2 2 0 0 0 2 2h16' }], ['path', { d: 'M8 17v-4' }], ['path', { d: 'M13 17V9' }], ['path', { d: 'M18 17V6' }]],
  // Categorías
  portatil: [['rect', { x: '4', y: '4', width: '16', height: '11', rx: '2' }], ['path', { d: 'M2 20h20' }]],
  reloj_mano: [['circle', { cx: '12', cy: '12', r: '6' }], ['path', { d: 'M12 10v2l1 1' }], ['path', { d: 'm16.1 7.7-.7-3.8a2 2 0 0 0-2-1.9h-2.8a2 2 0 0 0-2 1.9l-.7 3.8M7.9 16.3l.7 3.8a2 2 0 0 0 2 1.9h2.8a2 2 0 0 0 2-1.9l.7-3.8' }]],
  camiseta: [['path', { d: 'M20.4 6.6 16 4a4 4 0 0 1-8 0L3.6 6.6a1 1 0 0 0-.5 1.2l1 3a1 1 0 0 0 1.2.6L7 11v9a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-9l1.7.4a1 1 0 0 0 1.2-.6l1-3a1 1 0 0 0-.5-1.2' }]],
  lapiz: [['path', { d: 'M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z' }], ['path', { d: 'm15 5 4 4' }]],
  llave: [['circle', { cx: '7.5', cy: '15.5', r: '5.5' }], ['path', { d: 'm21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3' }]],
  documento: [['path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }], ['path', { d: 'M14 2v6h6M8 13h8M8 17h5' }]],
  balon: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M4.9 4.9c4.1 4.1 4.1 10.1 0 14.2M19.1 4.9c-4.1 4.1-4.1 10.1 0 14.2' }]],
  paquete: [['path', { d: 'M16.5 9.4 7.5 4.2' }], ['path', { d: 'M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7' }], ['path', { d: 'm3.3 7 8.7 5 8.7-5M12 22V12' }]],
} satisfies Record<string, Forma[]>;

export type NombreIcono = keyof typeof ICONOS;

export function icono(nombre: NombreIcono, clase = 'h-5 w-5'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `shrink-0 ${clase}`);
  for (const [etiqueta, atributos] of ICONOS[nombre] as Forma[]) {
    const forma = document.createElementNS(SVG_NS, etiqueta);
    for (const [clave, valor] of Object.entries(atributos)) forma.setAttribute(clave, valor);
    svg.append(forma);
  }
  return svg;
}

/** Icono y colores asociados a cada categoría de objeto. */
export interface EstiloCategoria {
  icono: NombreIcono;
  clase: string;
}

const CATEGORIAS: Record<string, EstiloCategoria> = {
  'Electrónica': { icono: 'portatil', clase: 'bg-sky-100 text-sky-700' },
  Accesorios: { icono: 'reloj_mano', clase: 'bg-violet-100 text-violet-700' },
  Ropa: { icono: 'camiseta', clase: 'bg-rose-100 text-rose-700' },
  'Papelería': { icono: 'lapiz', clase: 'bg-orange-100 text-orange-700' },
  Llaves: { icono: 'llave', clase: 'bg-yellow-100 text-yellow-700' },
  'Documentación': { icono: 'documento', clase: 'bg-orange-100 text-orange-700' },
  Deporte: { icono: 'balon', clase: 'bg-lime-100 text-lime-700' },
};

export function estiloCategoria(categoria: string): EstiloCategoria {
  return CATEGORIAS[categoria] ?? { icono: 'paquete', clase: 'bg-marca-50 text-marca-600' };
}
