import { beforeEach, describe, expect, it } from 'vitest';
import { fotoObjeto, selectorImagen } from '../src/components/foto';
import { tarjetaObjeto } from '../src/components/objeto';
import { esImagenSegura, medidasReducidas, validarArchivoImagen } from '../src/utils/imagen';

const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

beforeEach(() => {
  document.body.replaceChildren();
});

describe('validarArchivoImagen', () => {
  it('acepta JPG, PNG y WebP', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validarArchivoImagen({ type, size: 1000 })).toBeNull();
    }
  });

  it('rechaza otros formatos', () => {
    expect(validarArchivoImagen({ type: 'image/gif', size: 1000 })).toMatch(/Formato/);
    expect(validarArchivoImagen({ type: 'application/pdf', size: 1000 })).toMatch(/Formato/);
  });

  it('rechaza ficheros de más de 15 MB', () => {
    expect(validarArchivoImagen({ type: 'image/jpeg', size: 16 * 1024 * 1024 })).toMatch(/grande/);
  });
});

describe('medidasReducidas', () => {
  it('reduce el lado mayor al máximo conservando la proporción', () => {
    expect(medidasReducidas(4000, 3000, 1000)).toEqual({ ancho: 1000, alto: 750 });
    expect(medidasReducidas(1500, 3000, 1000)).toEqual({ ancho: 500, alto: 1000 });
  });

  it('no amplía fotos pequeñas', () => {
    expect(medidasReducidas(640, 480, 1000)).toEqual({ ancho: 640, alto: 480 });
  });
});

describe('esImagenSegura', () => {
  it('acepta data URLs de imagen y fotos de ejemplo propias', () => {
    expect(esImagenSegura(FOTO)).toBe(true);
    expect(esImagenSegura('/ejemplos/portatil.jpg')).toBe(true);
  });

  it('rechaza URLs externas, SVG, rutas raras y valores vacíos', () => {
    expect(esImagenSegura('https://example.com/a.jpg')).toBe(false);
    expect(esImagenSegura('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(esImagenSegura('/ejemplos/../secreto.jpg')).toBe(false);
    expect(esImagenSegura('javascript:alert(1)')).toBe(false);
    expect(esImagenSegura(null)).toBe(false);
    expect(esImagenSegura(undefined)).toBe(false);
  });
});

describe('fotoObjeto', () => {
  it('pinta la foto con texto alternativo y un botón para ampliarla', () => {
    const foto = fotoObjeto('/ejemplos/llavero.jpg', 'Llavero de Spiderman');
    expect(foto?.getAttribute('aria-label')).toBe('Ampliar foto: Llavero de Spiderman');
    expect(foto?.querySelector('img')?.getAttribute('alt')).toBe('Llavero de Spiderman');
  });

  it('no pinta nada si la foto no es segura', () => {
    expect(fotoObjeto('https://example.com/a.jpg', 'x')).toBeNull();
    expect(fotoObjeto(null, 'x')).toBeNull();
  });

  it('la tarjeta de objeto muestra la foto solo si la hay', () => {
    const base = { categoria: 'Llaves', titulo: 'Llavero', estado: 'EN_CUSTODIA' as const };
    expect(tarjetaObjeto({ ...base, imagen: '/ejemplos/llavero.jpg' }).querySelector('[data-testid="foto-objeto"]')).not.toBeNull();
    expect(tarjetaObjeto(base).querySelector('[data-testid="foto-objeto"]')).toBeNull();
  });
});

describe('selectorImagen', () => {
  it('sin foto inicial ofrece añadir una y su valor es null', () => {
    const selector = selectorImagen({ etiqueta: 'Foto' });
    expect(selector.valor()).toBeNull();
    expect(selector.elemento.textContent).toContain('Añadir una foto');
    const input = selector.elemento.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input?.accept).toBe('image/jpeg,image/png,image/webp');
    // La zona para elegir la foto es una etiqueta asociada al input (accesible con teclado).
    expect(selector.elemento.querySelector(`label[for="${input?.id}"]`)).not.toBeNull();
  });

  it('con foto inicial muestra la vista previa y permite quitarla', () => {
    const selector = selectorImagen({ etiqueta: 'Foto', inicial: FOTO });
    expect(selector.valor()).toBe(FOTO);
    expect(selector.elemento.querySelector('[data-testid="vista-previa-imagen"]')).not.toBeNull();

    selector.elemento.querySelector<HTMLButtonElement>('[data-testid="quitar-imagen"]')!.click();
    expect(selector.valor()).toBeNull();
    expect(selector.elemento.querySelector('[data-testid="vista-previa-imagen"]')).toBeNull();
  });

  it('ignora una foto inicial con origen no seguro', () => {
    expect(selectorImagen({ etiqueta: 'Foto', inicial: 'https://example.com/a.jpg' }).valor()).toBeNull();
  });
});
