// GESTOR: cómo funciona la conserjería de su entidad (cifras y gráficos).
import {
  barraSegmentada,
  barrasRanking,
  columnasAgrupadas,
  COLORES,
  tarjetaGrafico,
} from '../components/graficos';
import { enlace, estadistica, h, pagina, vacio } from '../components/ui';
import { api } from '../core/apiClient';
import { entidadesService } from '../services/entidades.service';
import { zonasService } from '../services/zonas.service';
import type { HallazgoAdmin, Reclamacion } from '../types/entities';
import {
  actividadSemanal,
  diasAtras,
  diasMediosHastaEntrega,
  enCustodiaMasDe,
  formatearDecimal,
  porCategoria,
  porEstado,
  porZona,
  tasaDevolucion,
} from '../utils/estadisticas';
import { resumir } from '../utils/formato';

/** Fila de cifras clave común a gestor y superadmin. */
export function filaCifras(...tarjetas: HTMLElement[]): HTMLElement {
  return h('div', { class: 'mt-7 grid gap-3 sm:grid-cols-2 sm:gap-3.5 xl:grid-cols-4' }, tarjetas);
}

/** Actividad semanal: encontrados frente a devueltos. */
export function graficoSemanal(hallazgos: HallazgoAdmin[], reclamaciones: Reclamacion[], ambito: string): HTMLElement {
  const actividad = actividadSemanal(hallazgos, reclamaciones);
  return tarjetaGrafico(
    'Últimas 8 semanas',
    `Objetos encontrados y devueltos cada semana ${ambito}.`,
    columnasAgrupadas({
      descripcion: 'Objetos encontrados y devueltos por semana',
      categorias: actividad.semanas,
      series: [
        { nombre: 'Encontrados', color: COLORES.violeta, valores: actividad.encontrados },
        { nombre: 'Devueltos', color: COLORES.aguamarina, valores: actividad.devueltos },
      ],
    }),
  );
}

/** Reparto actual por estado (custodia → reservado → entregado). */
export function graficoEstados(hallazgos: HallazgoAdmin[]): HTMLElement {
  const reparto = porEstado(hallazgos);
  return barraSegmentada({
    descripcion: 'Objetos por estado',
    partes: [
      { nombre: 'En custodia', valor: reparto.EN_CUSTODIA, color: COLORES.violeta, texto: 'blanco' },
      { nombre: 'Reservado', valor: reparto.RESERVADO, color: COLORES.naranja, texto: 'tinta' },
      { nombre: 'Entregado', valor: reparto.ENTREGADO, color: COLORES.aguamarina, texto: 'tinta' },
    ],
  });
}

export async function vistaEstadisticasGestor(): Promise<HTMLElement> {
  const [entidad, hallazgos, reclamaciones, zonas] = await Promise.all([
    entidadesService.miEntidad(),
    api.hallazgos.listarAdmin(),
    api.reclamaciones.todas(),
    zonasService.listar(),
  ]);
  const ahora = new Date();
  const tasa = tasaDevolucion(hallazgos);
  const dias = diasMediosHastaEntrega(hallazgos, reclamaciones);
  const esperando = enCustodiaMasDe(hallazgos, 30, ahora).sort((a, b) => a.fecha_encuentro.localeCompare(b.fecha_encuentro));
  const pendientes = reclamaciones.filter((r) => r.estado === 'PENDIENTE').length;

  const cabecera = {
    antetitulo: 'Gestor',
    titulo: 'Estadísticas',
    subtitulo: `Cómo va la conserjería de ${entidad.nombre}.`,
    lateral: filaCifras(
      estadistica('checkCirculo', `${tasa.porcentaje} %`, 'Tasa de devolución', 'marca', `${tasa.devueltos} de ${tasa.total} objetos`),
      estadistica('reloj', dias === null ? '—' : `${formatearDecimal(dias)} d`, 'Tiempo medio hasta la entrega', 'cielo', 'desde que se encuentra'),
      estadistica('alerta', esperando.length, 'Más de 30 días en custodia', 'ambar', 'conviene revisarlos'),
      estadistica('portapapeles', pendientes, 'Reclamaciones por revisar', 'rosa', 'pendientes de verificar'),
    ),
  };

  if (hallazgos.length === 0) {
    return pagina(cabecera, vacio('Todavía no hay objetos registrados: las estadísticas aparecerán con el primero.', undefined, 'grafico'));
  }

  return pagina(
    cabecera,
    graficoSemanal(hallazgos, reclamaciones, 'en tu entidad'),
    h(
      'div',
      { class: 'grid gap-5 lg:grid-cols-2' },
      tarjetaGrafico('Por categoría', 'Qué tipo de objetos se pierden más.', barrasRanking({ descripcion: 'Objetos por categoría', filas: porCategoria(hallazgos) })),
      tarjetaGrafico('Por zona', 'Dónde aparecen los objetos.', barrasRanking({ descripcion: 'Objetos por zona', filas: porZona(hallazgos, zonas) })),
    ),
    tarjetaGrafico(
      'Estado de los objetos',
      'Reparto actual de todo lo registrado.',
      graficoEstados(hallazgos),
      esperando.length > 0
        ? h(
            'div',
            { class: 'mt-6 border-t border-linea pt-4' },
            h('h3', { class: 'text-sm font-extrabold text-tinta' }, 'Llevan más de 30 días esperando'),
            h(
              'ul',
              { class: 'mt-2 space-y-1.5', 'data-testid': 'lista-esperando' },
              esperando.map((x) =>
                h(
                  'li',
                  { class: 'flex items-baseline justify-between gap-3 text-sm' },
                  h('span', { class: 'min-w-0 truncate font-medium text-tinta' }, resumir(x.descripcion_publica, 70)),
                  h('span', { class: 'shrink-0 font-bold tabular-nums text-suave' }, `${diasAtras(x.fecha_encuentro, ahora)} días`),
                ),
              ),
            ),
            h('p', { class: 'mt-3 text-sm' }, enlace('Ver los objetos en custodia', '/gestor/hallazgos')),
          )
        : null,
    ),
  );
}
