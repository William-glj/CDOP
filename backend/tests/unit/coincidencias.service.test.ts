import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/perdidas/perdidas.repository.js');
vi.mock('../../src/hallazgos/hallazgos.repository.js');

import {
  calcularPuntuacion,
  coincidenciasParaHallazgo,
  coincidenciasParaPerdida,
  filtrarCoincidencias,
} from '../../src/coincidencias/coincidencias.service.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import * as hallazgosRepo from '../../src/hallazgos/hallazgos.repository.js';
import { ForbiddenError, NotFoundError } from '../../src/http/errores.js';
import { hallazgo, perdida } from './fixtures.js';

const ALUMNO = '00000000-0000-0000-0000-000000000001';

function fecha(anio: number, mes: number, dia: number): Date {
  return new Date(anio, mes - 1, dia);
}

describe('calcularPuntuacion', () => {
  it('devuelve 0 cuando no hay ninguna coincidencia', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'Chaqueta azul',
      fecha_estimada: null,
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'Portátil negro',
    });
    expect(calcularPuntuacion(p, h)).toBe(0);
  });

  it('suma 3 por coincidencia de categoría', () => {
    const p = perdida({
      categoria: 'Electrónica',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'Chaqueta azul',
      fecha_estimada: null,
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'Portátil negro',
    });
    expect(calcularPuntuacion(p, h)).toBe(3);
  });

  it('suma 2 por coincidencia de zona', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Biblioteca'],
      descripcion: 'Chaqueta azul',
      fecha_estimada: null,
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'Portátil negro',
    });
    expect(calcularPuntuacion(p, h)).toBe(2);
  });

  it('suma 2 por coincidencia exacta de fecha', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'Chaqueta azul',
      fecha_estimada: fecha(2026, 12, 1),
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'Portátil negro',
      fecha_encuentro: fecha(2026, 12, 1),
    });
    expect(calcularPuntuacion(p, h)).toBe(2);
  });

  it('suma 1 por pérdida anterior a la fecha de encuentro', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'Chaqueta azul',
      fecha_estimada: fecha(2026, 12, 1),
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'Portátil negro',
      fecha_encuentro: fecha(2026, 12, 2),
    });
    expect(calcularPuntuacion(p, h)).toBe(1);
  });

  it('no suma por fecha cuando la pérdida es posterior al encuentro', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'Chaqueta azul',
      fecha_estimada: fecha(2026, 12, 3),
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'Portátil negro',
      fecha_encuentro: fecha(2026, 12, 2),
    });
    expect(calcularPuntuacion(p, h)).toBe(0);
  });

  it('suma 1 por cada palabra clave de la descripción', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'laptop black',
      fecha_estimada: null,
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'laptop black found',
    });
    // 'laptop' y 'black' aparecen en la descripción del hallazgo.
    expect(calcularPuntuacion(p, h)).toBe(2);
  });
});

describe('filtrarCoincidencias', () => {
  it('filtra puntuación > 0, ordena desc y elimina nota_privada', () => {
    const p = perdida({
      categoria: 'Electrónica',
      zonas_posibles: ['Biblioteca'],
      descripcion: 'laptop black',
      fecha_estimada: fecha(2026, 12, 1),
    });
    const fuerte = hallazgo({
      id: 'fuerte',
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'laptop black found',
      fecha_encuentro: fecha(2026, 12, 1),
    });
    const debil = hallazgo({
      id: 'debil',
      categoria: 'Electrónica',
      zona_encuentro: 'Cafetería',
      descripcion_publica: 'unrelated thing',
      fecha_encuentro: fecha(2026, 12, 20),
    });
    const sinMatch = hallazgo({
      id: 'sinmatch',
      categoria: 'Ropa',
      zona_encuentro: 'Gimnasio',
      descripcion_publica: 'unrelated thing',
      fecha_encuentro: fecha(2026, 11, 1),
    });

    const res = filtrarCoincidencias(p, [sinMatch, debil, fuerte]);

    expect(res).toHaveLength(2);
    expect(res[0].hallazgo.id).toBe(fuerte.id);
    expect(res[1].hallazgo.id).toBe(debil.id);
    expect(res[0].hallazgo).not.toHaveProperty('nota_privada');
  });

  it('devuelve lista vacía cuando no hay coincidencias', () => {
    const p = perdida({
      categoria: 'Ropa',
      zonas_posibles: ['Gimnasio'],
      descripcion: 'chaqueta azul',
      fecha_estimada: null,
    });
    const h = hallazgo({
      categoria: 'Electrónica',
      zona_encuentro: 'Biblioteca',
      descripcion_publica: 'portátil negro',
    });
    expect(filtrarCoincidencias(p, [h])).toEqual([]);
  });

  it('devuelve lista vacía ante listas vacías', () => {
    expect(filtrarCoincidencias(perdida(), [])).toEqual([]);
  });
});

describe('coincidenciasParaPerdida', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('devuelve las coincidencias sanitizadas para el propietario', async () => {
    vi.mocked(perdidasRepo.findById).mockResolvedValue(
      perdida({ alumno_id: ALUMNO }),
    );
    vi.mocked(hallazgosRepo.listar).mockResolvedValue([
      hallazgo(),
      hallazgo({ id: 'otro', categoria: 'Ropa', zona_encuentro: 'Gimnasio' }),
    ]);

    const res = await coincidenciasParaPerdida(ALUMNO, 'p1');

    expect(res.length).toBeGreaterThan(0);
    expect(res[0].hallazgo).not.toHaveProperty('nota_privada');
  });

  it('rechaza pérdida ajena (ForbiddenError)', async () => {
    vi.mocked(perdidasRepo.findById).mockResolvedValue(
      perdida({ alumno_id: 'otro' }),
    );
    await expect(coincidenciasParaPerdida(ALUMNO, 'p1')).rejects.toThrow(ForbiddenError);
  });

  it('rechaza pérdida inexistente (NotFoundError)', async () => {
    vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
    await expect(coincidenciasParaPerdida(ALUMNO, 'p1')).rejects.toThrow(NotFoundError);
  });
});

describe('coincidenciasParaHallazgo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('devuelve pérdidas abiertas que coinciden', async () => {
    vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());
    vi.mocked(perdidasRepo.listarTodas).mockResolvedValue([
      perdida(),
      perdida({ id: 'p2', estado: 'CERRADA', categoria: 'Ropa' }),
    ]);

    const res = await coincidenciasParaHallazgo('h1');
    expect(res.length).toBeGreaterThan(0);
    expect(res[0].perdida.estado).toBe('ABIERTA');
  });

  it('rechaza hallazgo inexistente (NotFoundError)', async () => {
    vi.mocked(hallazgosRepo.findById).mockResolvedValue(null);
    await expect(coincidenciasParaHallazgo('h1')).rejects.toThrow(NotFoundError);
  });

  it('devuelve lista vacía sin pérdidas abiertas coincidentes', async () => {
    vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());
    vi.mocked(perdidasRepo.listarTodas).mockResolvedValue([]);
    expect(await coincidenciasParaHallazgo('h1')).toEqual([]);
  });
});
