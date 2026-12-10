// Código QR en SVG generado en el propio navegador. La librería solo calcula la
// matriz de módulos; el dibujo se hace con createElementNS (sin innerHTML).
import qrcode from 'qrcode-generator';

const SVG_NS = 'http://www.w3.org/2000/svg';
/** Margen blanco alrededor del código (4 módulos, lo que pide el estándar). */
const MARGEN = 4;

/** Devuelve el trazado (atributo `d`) con un cuadrado por cada módulo oscuro. */
export function trazadoQr(texto: string): { lado: number; d: string } {
  const qr = qrcode(0, 'M');
  qr.addData(texto);
  qr.make();
  const modulos = qr.getModuleCount();
  const partes: string[] = [];
  for (let fila = 0; fila < modulos; fila += 1) {
    for (let columna = 0; columna < modulos; columna += 1) {
      if (qr.isDark(fila, columna)) partes.push(`M${columna + MARGEN} ${fila + MARGEN}h1v1h-1z`);
    }
  }
  return { lado: modulos + MARGEN * 2, d: partes.join('') };
}

/** QR accesible (role="img" con su descripción) que escala sin perder nitidez. */
export function codigoQr(texto: string, descripcion: string, clase = 'h-40 w-40'): SVGSVGElement {
  const { lado, d } = trazadoQr(texto);
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${lado} ${lado}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', descripcion);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('class', clase);
  svg.setAttribute('data-testid', 'codigo-qr');

  const fondo = document.createElementNS(SVG_NS, 'rect');
  fondo.setAttribute('width', String(lado));
  fondo.setAttribute('height', String(lado));
  fondo.setAttribute('fill', '#ffffff');
  const modulos = document.createElementNS(SVG_NS, 'path');
  modulos.setAttribute('d', d);
  modulos.setAttribute('fill', '#1d1b3a');
  svg.append(fondo, modulos);
  return svg;
}

/** Enlace que abre directamente el alta en el centro (lo que codifica el QR). */
export function enlaceUnirse(codigo: string, origen: string = window.location.origin): string {
  return `${origen}/unirse/${encodeURIComponent(codigo)}`;
}
