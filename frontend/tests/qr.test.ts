import { describe, expect, it } from 'vitest';
import { codigoQr, enlaceUnirse, trazadoQr } from '../src/components/qr';

describe('Código QR de invitación', () => {
  it('genera un QR cuadrado con margen y módulos oscuros', () => {
    const { lado, d } = trazadoQr('https://cdop.vercel.app/unirse/N6Y9-W1M8');
    // Versión 3 o superior (29+ módulos) más 4 módulos de margen por cada lado.
    expect(lado).toBeGreaterThanOrEqual(29 + 8);
    expect((lado - 8 - 17) % 4).toBe(0);
    expect(d.length).toBeGreaterThan(100);
    expect(d.startsWith('M')).toBe(true);
  });

  it('el mismo texto produce siempre el mismo dibujo', () => {
    expect(trazadoQr('ABC').d).toBe(trazadoQr('ABC').d);
    expect(trazadoQr('ABC').d).not.toBe(trazadoQr('ABD').d);
  });

  it('se dibuja como SVG accesible, sin innerHTML', () => {
    const svg = codigoQr('https://ejemplo.test/unirse/AAAA-BBBB', 'QR para unirse al Instituto');
    expect(svg.tagName.toLowerCase()).toBe('svg');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('QR para unirse al Instituto');
    expect(svg.querySelectorAll('rect')).toHaveLength(1);
    expect(svg.querySelector('path')?.getAttribute('d')).toMatch(/^M\d+ \d+h1v1h-1z/);
  });

  it('el enlace apunta a /unirse/:codigo del propio sitio', () => {
    expect(enlaceUnirse('N6Y9-W1M8', 'https://cdop.vercel.app')).toBe('https://cdop.vercel.app/unirse/N6Y9-W1M8');
  });
});
