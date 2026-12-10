import { describe, expect, it, vi } from 'vitest';
import { aFechaInput, formatearFecha, infoEstado, pluralizar, resumir } from '../src/utils/formato';
import { calcularCoincidenciaCombinada, normalizarTexto, similitudPalabras } from '../src/utils/texto';
import {
  esEmail,
  esFechaValida,
  hayErrores,
  validarHallazgo,
  validarLogin,
  validarPerdida,
  validarReclamacion,
  validarRegistro,
} from '../src/utils/validacion';

describe('formato', () => {
  it('formatea fechas sin desplazar el día y tolera valores vacíos', () => {
    expect(formatearFecha('2026-12-01')).toBe('01/12/2026');
    expect(formatearFecha(null)).toBe('—');
    expect(formatearFecha('no es fecha')).toBe('—');
  });

  it('convierte a formato de <input type="date">', () => {
    expect(aFechaInput('2026-03-09')).toBe('2026-03-09');
    expect(aFechaInput(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(aFechaInput(null)).toBe('');
  });

  it('da texto legible a cada estado', () => {
    expect(infoEstado('EN_CUSTODIA').texto).toBe('En custodia');
    expect(infoEstado('RECHAZADA').clase).toContain('rose');
  });

  it('pluraliza y resume', () => {
    expect(pluralizar(1, 'punto', 'puntos')).toBe('1 punto');
    expect(pluralizar(3, 'punto', 'puntos')).toBe('3 puntos');
    expect(resumir('corto')).toBe('corto');
    expect(resumir('a'.repeat(20), 10)).toHaveLength(10);
  });
});

describe('validacion', () => {
  it('valida emails y fechas', () => {
    expect(esEmail('ana@centro.edu')).toBe(true);
    expect(esEmail('ana@centro')).toBe(false);
    expect(esFechaValida('2026-02-28')).toBe(true);
    expect(esFechaValida('28/02/2026')).toBe(false);
  });

  it('valida el login', () => {
    expect(validarLogin({ email: '', password: '' })).toEqual({ email: 'Introduce tu email', password: 'Introduce tu contraseña' });
    expect(hayErrores(validarLogin({ email: 'a@b.es', password: 'x' }))).toBe(false);
  });

  it('valida el registro (contraseña mínima y confirmación)', () => {
    const errores = validarRegistro({ nombre: 'Ana', email: 'mal', password: 'corta', confirmacion: 'otra' });
    expect(Object.keys(errores).sort()).toEqual(['confirmacion', 'email', 'password']);
    expect(validarRegistro({ nombre: 'Ana', email: 'a@b.es', password: '12345678', confirmacion: '12345678' })).toEqual({});
  });

  it('valida una pérdida y rechaza fechas futuras', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 2, 12));
    try {
      expect(validarPerdida({ categoria: '', descripcion: 'abc', fecha_estimada: '2026-12-03', zona_id: '' })).toEqual({
        categoria: 'Elige una categoría',
        descripcion: 'Describe el objeto (mínimo 5 caracteres)',
        fecha_estimada: 'La fecha no puede ser futura',
      });
      expect(
        validarPerdida({ categoria: 'Ropa', descripcion: 'Sudadera azul', fecha_estimada: '', zona_id: 'z1' }),
      ).toEqual({});
    } finally {
      vi.useRealTimers();
    }
  });

  it('valida un hallazgo (la fecha, la zona y la nota privada son obligatorias)', () => {
    const errores = validarHallazgo({
      categoria: 'Ropa',
      descripcion_publica: 'Sudadera azul',
      nota_privada: '',
      zona_id: '',
      fecha_encuentro: '',
    });
    expect(Object.keys(errores).sort()).toEqual(['fecha_encuentro', 'nota_privada', 'zona_id']);
  });

  it('valida una reclamación', () => {
    expect(Object.keys(validarReclamacion({ perdida_id: '', respuesta_verificacion: 'a' }))).toHaveLength(2);
    expect(validarReclamacion({ perdida_id: 'p1', respuesta_verificacion: 'pegatina roja' })).toEqual({});
  });
});

describe('texto', () => {
  it('normaliza tildes y mayúsculas', () => {
    expect(normalizarTexto('Cafetería ÁRBOL')).toBe('cafeteria arbol');
  });

  it('mide qué parte de la nota privada aparece en la respuesta', () => {
    expect(similitudPalabras('Tiene una pegatina ROJA en la tapa', 'Pegatina roja en la tapa')).toBe(1);
    expect(similitudPalabras('Es negro', 'Pegatina roja en la tapa')).toBe(0);
    expect(similitudPalabras('pegatina azul', 'Pegatina roja')).toBe(0.5);
    expect(similitudPalabras('lo que sea', '')).toBe(0);
  });

  it('combina la nota privada y los puntos de compatibilidad en un único porcentaje', () => {
    // Nota 100% + 9 puntos (90%) → media de 95%.
    expect(calcularCoincidenciaCombinada('Tiene una pegatina roja', 'Pegatina roja', 9)).toEqual({
      notaPrivada: 100,
      puntosCompatibilidad: 9,
      compatibilidad: 90,
      total: 95,
    });

    // Sin coincidencia de nota y sin puntos → total 0.
    expect(calcularCoincidenciaCombinada('nada', 'Pegatina roja', 0)).toEqual({
      notaPrivada: 0,
      puntosCompatibilidad: 0,
      compatibilidad: 0,
      total: 0,
    });

    // Los puntos de compatibilidad se topan en el 100%.
    expect(calcularCoincidenciaCombinada('lo que sea', '', 25).compatibilidad).toBe(100);
  });
});
