// SUPERADMIN: visión global de la plataforma y comparativa entre entidades.
import { barrasRanking, listaMedidores, tablaDatos, tarjetaGrafico } from '../components/graficos';
import { estadistica, h, pagina } from '../components/ui';
import { api } from '../core/apiClient';
import { filaCifras, graficoEstados, graficoSemanal } from '../gestor/estadisticas';
import { entidadesService } from '../services/entidades.service';
import {
  diasMediosHastaEntrega,
  enCustodiaMasDe,
  formatearDecimal,
  porCategoria,
  resumenPorEntidad,
  tasaDevolucion,
} from '../utils/estadisticas';

export async function vistaEstadisticasSuperadmin(): Promise<HTMLElement> {
  const [entidades, hallazgos, reclamaciones] = await Promise.all([
    entidadesService.listar(),
    api.hallazgos.listarAdmin(),
    api.reclamaciones.todas(),
  ]);
  const ahora = new Date();
  const tasa = tasaDevolucion(hallazgos);
  const dias = diasMediosHastaEntrega(hallazgos, reclamaciones);
  const activas = entidades.filter((e) => e.activa).length;
  const resumen = resumenPorEntidad(entidades, hallazgos, reclamaciones, ahora);

  return pagina(
    {
      antetitulo: 'Superadmin',
      titulo: 'Estadísticas',
      subtitulo: 'Toda la plataforma de un vistazo y cada entidad comparada con las demás.',
      lateral: filaCifras(
        estadistica('caja', `${activas} de ${entidades.length}`, 'Entidades activas', 'cielo', 'las suspendidas no operan'),
        estadistica('checkCirculo', `${tasa.porcentaje} %`, 'Tasa de devolución global', 'marca', `${tasa.devueltos} de ${tasa.total} objetos`),
        estadistica('reloj', dias === null ? '—' : `${formatearDecimal(dias)} d`, 'Tiempo medio hasta la entrega', 'rosa', 'en toda la plataforma'),
        estadistica('alerta', enCustodiaMasDe(hallazgos, 30, ahora).length, 'Más de 30 días en custodia', 'ambar', 'en todas las entidades'),
      ),
    },
    graficoSemanal(hallazgos, reclamaciones, 'en todas las entidades'),
    h(
      'div',
      { class: 'grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' },
      tarjetaGrafico(
        'Devoluciones por entidad',
        'Qué parte de lo encontrado ha vuelto ya a su dueño.',
        listaMedidores({
          descripcion: 'Tasa de devolución por entidad',
          filas: resumen.map((r) => ({
            nombre: r.nombre,
            porcentaje: r.porcentaje,
            detalle: `${r.devueltos} de ${r.registrados} objetos`,
            nota: r.activa ? undefined : 'suspendida',
          })),
        }),
        tablaDatos(
          'Comparativa por entidad',
          ['Entidad', 'Registrados', 'Devueltos', 'Tasa', 'Más de 30 días', 'Reclamaciones pendientes'],
          resumen.map((r) => [r.nombre, r.registrados, r.devueltos, `${r.porcentaje} %`, r.esperandoMucho, r.pendientes]),
        ),
      ),
      tarjetaGrafico('Estado de los objetos', 'Reparto actual en toda la plataforma.', graficoEstados(hallazgos)),
    ),
    tarjetaGrafico('Por categoría', 'Qué se pierde más en todas las entidades.', barrasRanking({ descripcion: 'Objetos por categoría en la plataforma', filas: porCategoria(hallazgos) })),
  );
}
