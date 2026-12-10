import { beforeEach, describe, expect, it } from 'vitest';
import { barraSegmentada, barrasRanking, columnasAgrupadas, listaMedidores, marcasEje, tablaDatos } from '../src/components/graficos';
import {
  actividadSemanal,
  diasAtras,
  diasMediosHastaEntrega,
  enCustodiaMasDe,
  formatearDecimal,
  porCategoria,
  porEstado,
  porZona,
  resumenPorEntidad,
  tasaDevolucion,
} from '../src/utils/estadisticas';
import type { EstadoHallazgo } from '../src/types/entities';

const AHORA = new Date(2026, 11, 10, 12, 0, 0); // 10/12/2026 12:00 (hora local)
const haceDias = (dias: number): string => new Date(2026, 11, 10 - dias, 9, 0, 0).toISOString();

function hallazgo(id: string, dias: number, estado: EstadoHallazgo = 'EN_CUSTODIA', extra: Partial<{ categoria: string; zona_id: string | null; entidad_id: string }> = {}) {
  return { id, fecha_encuentro: haceDias(dias), estado, categoria: 'Ropa', zona_id: 'z1', entidad_id: 'e1', ...extra };
}

beforeEach(() => {
  document.body.replaceChildren();
});

describe('cálculos de estadísticas', () => {
  it('cuenta los días transcurridos por días naturales', () => {
    expect(diasAtras(haceDias(0), AHORA)).toBe(0);
    expect(diasAtras(haceDias(31), AHORA)).toBe(31);
  });

  it('reparte encontrados y devueltos en las últimas 8 semanas (la actual al final)', () => {
    const actividad = actividadSemanal(
      [hallazgo('a', 0), hallazgo('b', 6), hallazgo('c', 7), hallazgo('d', 55), hallazgo('e', 56)],
      [{ fecha_entrega: haceDias(1) }, { fecha_entrega: null }, { fecha_entrega: haceDias(20) }],
      AHORA,
    );
    expect(actividad.semanas).toHaveLength(8);
    expect(actividad.encontrados).toEqual([1, 0, 0, 0, 0, 0, 1, 2]);
    expect(actividad.devueltos).toEqual([0, 0, 0, 0, 0, 1, 0, 1]);
    expect(actividad.semanas[7].rango).toBe('4 dic – 10 dic');
  });

  it('calcula la tasa de devolución y el tiempo medio hasta la entrega', () => {
    const lista = [hallazgo('a', 10, 'ENTREGADO'), hallazgo('b', 4, 'ENTREGADO'), hallazgo('c', 2), hallazgo('d', 1, 'RESERVADO')];
    expect(tasaDevolucion(lista)).toEqual({ devueltos: 2, total: 4, porcentaje: 50 });
    expect(tasaDevolucion([])).toEqual({ devueltos: 0, total: 0, porcentaje: 0 });
    const media = diasMediosHastaEntrega(lista, [
      { hallazgo_id: 'a', fecha_entrega: haceDias(6) },
      { hallazgo_id: 'b', fecha_entrega: haceDias(2) },
      { hallazgo_id: 'c', fecha_entrega: null },
    ]);
    expect(media).toBeCloseTo(3, 5);
    expect(diasMediosHastaEntrega(lista, [])).toBeNull();
    expect(formatearDecimal(3.25)).toBe('3,3');
  });

  it('detecta los objetos que llevan más de 30 días en custodia', () => {
    const lista = [hallazgo('a', 45), hallazgo('b', 30), hallazgo('c', 60, 'ENTREGADO'), hallazgo('d', 31)];
    expect(enCustodiaMasDe(lista, 30, AHORA).map((x) => x.id)).toEqual(['a', 'd']);
  });

  it('agrupa por categoría, zona y estado, de más a menos', () => {
    const lista = [
      hallazgo('a', 1, 'EN_CUSTODIA', { categoria: 'Llaves', zona_id: 'z2' }),
      hallazgo('b', 1, 'ENTREGADO', { categoria: 'Ropa' }),
      hallazgo('c', 1, 'RESERVADO', { categoria: 'Ropa', zona_id: null }),
    ];
    expect(porCategoria(lista)).toEqual([{ etiqueta: 'Ropa', valor: 2 }, { etiqueta: 'Llaves', valor: 1 }]);
    expect(porZona(lista, [{ id: 'z1', nombre: 'Biblioteca' }, { id: 'z2', nombre: 'Patio' }])).toEqual([
      { etiqueta: 'Biblioteca', valor: 1 },
      { etiqueta: 'Patio', valor: 1 },
      { etiqueta: 'Sin zona', valor: 1 },
    ]);
    expect(porEstado(lista)).toEqual({ EN_CUSTODIA: 1, RESERVADO: 1, ENTREGADO: 1 });
  });

  it('resume cada entidad para el superadmin', () => {
    const resumen = resumenPorEntidad(
      [{ id: 'e1', nombre: 'Instituto', activa: true }, { id: 'e2', nombre: 'Gimnasio', activa: false }],
      [hallazgo('a', 40), hallazgo('b', 1, 'ENTREGADO'), hallazgo('c', 1, 'ENTREGADO', { entidad_id: 'e2' })],
      [{ entidad_id: 'e1', estado: 'PENDIENTE' }, { entidad_id: 'e2', estado: 'APROBADA' }],
      AHORA,
    );
    expect(resumen[0]).toMatchObject({ nombre: 'Instituto', registrados: 2, devueltos: 1, porcentaje: 50, pendientes: 1, esperandoMucho: 1 });
    expect(resumen[1]).toMatchObject({ nombre: 'Gimnasio', activa: false, porcentaje: 100, pendientes: 0 });
  });
});

describe('gráficos', () => {
  it('elige marcas de eje limpias', () => {
    expect(marcasEje(4)).toEqual([0, 1, 2, 3, 4]);
    expect(marcasEje(7)).toEqual([0, 2, 4, 6, 8]);
    expect(marcasEje(23)).toEqual([0, 5, 10, 15, 20, 25]);
  });

  it('las columnas tienen leyenda, nombre accesible por semana, tooltip con todas las series y tabla', () => {
    const grafico = columnasAgrupadas({
      descripcion: 'Actividad semanal',
      categorias: [{ etiqueta: '1 dic', rango: '1 dic – 7 dic' }, { etiqueta: '8 dic', rango: '8 dic – 14 dic' }],
      series: [
        { nombre: 'Encontrados', color: '#5b4ee8', valores: [3, 1] },
        { nombre: 'Devueltos', color: '#00a888', valores: [0, 2] },
      ],
    });
    document.body.append(grafico);
    const grupos = grafico.querySelectorAll<HTMLElement>('[data-testid="grupo-columnas"]');
    expect(grupos).toHaveLength(2);
    expect(grupos[0].getAttribute('aria-label')).toBe('Semana 1 dic – 7 dic: 3 objetos encontrados, 0 objetos devueltos');
    expect(grupos[0].tabIndex).toBe(0);
    expect(grafico.querySelector('[aria-label="Leyenda"]')?.textContent).toBe('EncontradosDevueltos');

    grupos[1].dispatchEvent(new FocusEvent('focus'));
    const tooltip = grafico.querySelector('[data-testid="tooltip"]');
    expect(tooltip?.classList.contains('hidden')).toBe(false);
    expect(tooltip?.textContent).toContain('8 dic – 14 dic');
    expect(tooltip?.textContent).toContain('2Devueltos');
    grupos[1].dispatchEvent(new FocusEvent('blur'));
    expect(tooltip?.classList.contains('hidden')).toBe(true);

    const filas = grafico.querySelectorAll('[data-testid="tabla-datos"] tbody tr');
    expect([...filas].map((f) => f.textContent)).toEqual(['1 dic – 7 dic30', '8 dic – 14 dic12']);
  });

  it('el ranking imprime el valor de cada barra y no usa el color en el texto', () => {
    const grafico = barrasRanking({ descripcion: 'Por zona', filas: [{ etiqueta: 'Biblioteca', valor: 4 }, { etiqueta: 'Patio', valor: 1 }] });
    const filas = grafico.querySelectorAll('[data-testid="fila-ranking"]');
    expect(filas).toHaveLength(2);
    expect(filas[0].textContent).toBe('Biblioteca4');
    expect(grafico.innerHTML).not.toContain('color:#5b4ee8');
  });

  it('la barra segmentada omite las partes vacías pero las mantiene en la leyenda y la tabla', () => {
    const grafico = barraSegmentada({
      descripcion: 'Estados',
      partes: [
        { nombre: 'En custodia', valor: 3, color: '#5b4ee8', texto: 'blanco' },
        { nombre: 'Reservado', valor: 0, color: '#f47230', texto: 'tinta' },
        { nombre: 'Entregado', valor: 1, color: '#00a888', texto: 'tinta' },
      ],
    });
    const bloques = grafico.querySelectorAll('[data-testid="bloque"]');
    expect([...bloques].map((b) => b.getAttribute('aria-label'))).toEqual(['En custodia: 3 (75 %)', 'Entregado: 1 (25 %)']);
    expect(grafico.querySelector('[aria-label="Leyenda"]')?.textContent).toBe('En custodiaReservadoEntregado');
    expect(grafico.querySelectorAll('[data-testid="tabla-datos"] tbody tr')).toHaveLength(3);
  });

  it('la lista de medidores expone cada proporción como meter accesible', () => {
    const lista = listaMedidores({ descripcion: 'Devoluciones', filas: [{ nombre: 'Instituto', porcentaje: 31, detalle: '5 de 16 objetos' }] });
    const medidor = lista.querySelector('[role="meter"]');
    expect(medidor?.getAttribute('aria-valuenow')).toBe('31');
    expect(lista.textContent).toContain('31 %');
  });

  it('la tabla de datos se puede desplazar con el teclado cuando no cabe', () => {
    const tabla = tablaDatos('Comparativa por entidad', ['Entidad', 'Objetos'], [['Instituto Demo', 16]]);
    const region = tabla.querySelector<HTMLElement>('[role="region"]');
    expect(region?.getAttribute('aria-label')).toBe('Comparativa por entidad');
    expect(region?.tabIndex).toBe(0);
    expect(region?.querySelector('table caption')?.textContent).toBe('Comparativa por entidad');
  });
});
