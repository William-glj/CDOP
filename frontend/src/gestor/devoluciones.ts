// GESTOR: revisar reclamaciones (aprobar / rechazar) y confirmar la entrega física.
import {
  alerta,
  botonConfirmable,
  claseBoton,
  dato,
  enlace,
  h,
  insigniaEstado,
  mensajeDeError,
  pagina,
  pestanas,
  tarjeta,
  toast,
  vacio,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { zonasService } from '../services/zonas.service';
import type { HallazgoAdmin, Reclamacion, ReclamacionDetalle } from '../types/entities';
import { formatearFecha, resumir } from '../utils/formato';
import { similitudPalabras } from '../utils/texto';

export type FiltroReclamacion = 'PENDIENTE' | 'POR_ENTREGAR' | 'ENTREGADA' | 'RECHAZADA' | 'TODAS';

export function cumpleFiltro(reclamacion: Reclamacion, filtro: FiltroReclamacion): boolean {
  switch (filtro) {
    case 'PENDIENTE':
      return reclamacion.estado === 'PENDIENTE';
    case 'POR_ENTREGAR':
      return reclamacion.estado === 'APROBADA' && !reclamacion.fecha_entrega;
    case 'ENTREGADA':
      return reclamacion.fecha_entrega !== null;
    case 'RECHAZADA':
      return reclamacion.estado === 'RECHAZADA';
    case 'TODAS':
      return true;
  }
}

const FILTROS: Array<{ valor: FiltroReclamacion; texto: string }> = [
  { valor: 'PENDIENTE', texto: 'Pendientes' },
  { valor: 'POR_ENTREGAR', texto: 'Por entregar' },
  { valor: 'ENTREGADA', texto: 'Entregadas' },
  { valor: 'RECHAZADA', texto: 'Rechazadas' },
  { valor: 'TODAS', texto: 'Todas' },
];

function esFiltro(valor: string | null): valor is FiltroReclamacion {
  return FILTROS.some((f) => f.valor === valor);
}

function filaReclamacion(reclamacion: Reclamacion, hallazgo?: HallazgoAdmin): HTMLElement {
  return h(
    'li',
    { class: 'flex flex-wrap items-center justify-between gap-3 px-5 py-4', 'data-testid': 'fila-reclamacion', 'data-id': reclamacion.id },
    h(
      'div',
      { class: 'min-w-0' },
      h('p', { class: 'font-medium text-slate-900' }, hallazgo ? resumir(hallazgo.descripcion_publica, 60) : 'Hallazgo'),
      h(
        'p',
        { class: 'mt-1 text-sm text-slate-500' },
        `Prueba: "${resumir(reclamacion.respuesta_verificacion, 60)}" · ${formatearFecha(reclamacion.creado_en)}`,
      ),
    ),
    h(
      'div',
      { class: 'flex items-center gap-3' },
      insigniaEstado(reclamacion.estado),
      h('a', { href: `/gestor/reclamaciones/${reclamacion.id}`, class: claseBoton('secundario', true), 'data-testid': 'revisar' }, 'Revisar'),
    ),
  );
}

export async function vistaReclamacionesGestor(ctx: ContextoRuta): Promise<HTMLElement> {
  const [reclamaciones, hallazgos] = await Promise.all([api.reclamaciones.todas(), api.hallazgos.listarAdmin()]);
  const hallazgosPorId = new Map(hallazgos.map((x) => [x.id, x]));
  const parametro = ctx.query.get('estado');
  let filtro: FiltroReclamacion = esFiltro(parametro) ? parametro : 'PENDIENTE';

  const lista = h('div');
  const pintar = (): void => {
    const visibles = reclamaciones.filter((r) => cumpleFiltro(r, filtro));
    lista.replaceChildren(
      visibles.length === 0
        ? vacio('No hay reclamaciones en este estado.')
        : h(
            'ul',
            { class: 'divide-y divide-slate-100 rounded-xl bg-white shadow-sm ring-1 ring-slate-200', 'data-testid': 'lista-reclamaciones-admin' },
            visibles.map((r) => filaReclamacion(r, hallazgosPorId.get(r.hallazgo_id))),
          ),
    );
  };
  pintar();

  const contar = (f: FiltroReclamacion): number => reclamaciones.filter((r) => cumpleFiltro(r, f)).length;

  return pagina(
    { titulo: 'Reclamaciones', subtitulo: 'Comprueba las pruebas de propiedad y gestiona las devoluciones.' },
    pestanas<FiltroReclamacion>(
      FILTROS.map((f) => ({ valor: f.valor, texto: `${f.texto} (${contar(f.valor)})` })),
      filtro,
      (valor) => {
        filtro = valor;
        window.history.replaceState(null, '', `/gestor/reclamaciones?estado=${valor}`);
        pintar();
      },
    ),
    lista,
  );
}

function indicadorSimilitud(respuesta: string, nota: string): HTMLElement {
  const porcentaje = Math.round(similitudPalabras(respuesta, nota) * 100);
  const color = porcentaje >= 60 ? 'text-emerald-700' : porcentaje >= 30 ? 'text-amber-700' : 'text-rose-700';
  return h(
    'p',
    { class: `text-sm ${color}`, 'data-testid': 'similitud' },
    `Palabras de la nota privada que aparecen en la respuesta: ${porcentaje}%. `,
    h('span', { class: 'text-slate-500' }, 'Es solo una pista: decide tú.'),
  );
}

function accionesReclamacion(detalle: ReclamacionDetalle, recargar: () => void): HTMLElement {
  const { reclamacion, hallazgo } = detalle;
  const zonaError = h('div');

  const ejecutar = (accion: () => Promise<Reclamacion>, mensaje: string) => async (): Promise<void> => {
    zonaError.replaceChildren();
    try {
      await accion();
      toast(mensaje);
      recargar();
    } catch (error) {
      zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
    }
  };

  let contenido: Node[];
  if (reclamacion.estado === 'PENDIENTE' && hallazgo.estado === 'EN_CUSTODIA') {
    contenido = [
      h('p', { class: 'text-sm text-slate-600' }, 'Al aprobar, el objeto queda reservado y el resto de reclamaciones pendientes sobre él se rechazan automáticamente.'),
      h(
        'div',
        { class: 'flex flex-wrap gap-2' },
        botonConfirmable('Aprobar', '¿Aprobar? Pulsa otra vez', 'exito', ejecutar(() => api.reclamaciones.aprobar(reclamacion.id), 'Reclamación aprobada'), 'aprobar'),
        botonConfirmable('Rechazar', '¿Rechazar? Pulsa otra vez', 'peligro', ejecutar(() => api.reclamaciones.rechazar(reclamacion.id), 'Reclamación rechazada'), 'rechazar'),
      ),
    ];
  } else if (reclamacion.estado === 'PENDIENTE') {
    contenido = [
      alerta('aviso', 'Este objeto ya está asignado a otra reclamación.'),
      botonConfirmable('Rechazar', '¿Rechazar? Pulsa otra vez', 'peligro', ejecutar(() => api.reclamaciones.rechazar(reclamacion.id), 'Reclamación rechazada'), 'rechazar'),
    ];
  } else if (reclamacion.estado === 'APROBADA' && !reclamacion.fecha_entrega) {
    contenido = [
      h('p', { class: 'text-sm text-slate-600' }, 'Cuando el cliente recoja el objeto, confirma la entrega. Su pérdida se marcará como resuelta.'),
      botonConfirmable(
        'Confirmar entrega',
        '¿Entregado? Pulsa otra vez',
        'primario',
        ejecutar(() => api.reclamaciones.entregar(reclamacion.id), 'Entrega confirmada'),
        'entregar',
      ),
    ];
  } else if (reclamacion.fecha_entrega) {
    contenido = [alerta('exito', `Objeto entregado el ${formatearFecha(reclamacion.fecha_entrega)}.`)];
  } else {
    contenido = [alerta('info', 'Reclamación rechazada. No hay acciones pendientes.')];
  }

  return tarjeta([h('h2', { class: 'mb-3 font-semibold text-slate-900' }, 'Decisión'), h('div', { class: 'space-y-3' }, contenido), zonaError], '', {
    'data-testid': 'acciones-reclamacion',
  });
}

export async function vistaDetalleReclamacion(ctx: ContextoRuta): Promise<HTMLElement> {
  const detalle = await api.reclamaciones.detalle(ctx.params.id);
  const [zonas] = await Promise.all([zonasService.listar()]);
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const { reclamacion, perdida, hallazgo } = detalle;
  const recargar = (): void => ctx.navegar(`/gestor/reclamaciones/${reclamacion.id}`, { reemplazar: true });

  return pagina(
    {
      titulo: 'Revisar reclamación',
      subtitulo: `Recibida el ${formatearFecha(reclamacion.creado_en)}`,
      acciones: h('div', { class: 'flex items-center gap-3' }, insigniaEstado(reclamacion.estado), enlace('← Todas las reclamaciones', '/gestor/reclamaciones')),
    },
    h(
      'div',
      { class: 'grid gap-4 md:grid-cols-2' },
      tarjeta([
        h('p', { class: 'text-xs font-medium uppercase tracking-wide text-slate-500' }, 'Respuesta del cliente'),
        h('p', { class: 'mt-2 text-lg text-slate-900', 'data-testid': 'respuesta-cliente' }, reclamacion.respuesta_verificacion),
      ]),
      h(
        'article',
        { class: 'rounded-xl bg-amber-50 p-5 shadow-sm ring-1 ring-amber-200' },
        h('p', { class: 'text-xs font-medium uppercase tracking-wide text-amber-700' }, '🔒 Nota privada del gestor'),
        h('p', { class: 'mt-2 text-lg text-amber-950', 'data-testid': 'nota-privada' }, hallazgo.nota_privada),
      ),
    ),
    indicadorSimilitud(reclamacion.respuesta_verificacion, hallazgo.nota_privada),
    h(
      'div',
      { class: 'grid gap-4 md:grid-cols-2' },
      tarjeta([
        h('div', { class: 'flex items-center justify-between' }, h('h2', { class: 'font-semibold text-slate-900' }, 'Objeto encontrado'), insigniaEstado(hallazgo.estado)),
        h(
          'dl',
          { class: 'mt-4 grid gap-4 sm:grid-cols-2' },
          dato('Descripción', hallazgo.descripcion_publica),
          dato('Categoría', hallazgo.categoria),
          dato('Zona', hallazgo.zona_id ? (nombreZona.get(hallazgo.zona_id) ?? '—') : '—'),
          dato('Fecha', formatearFecha(hallazgo.fecha_encuentro)),
        ),
      ]),
      perdida
        ? tarjeta([
            h('div', { class: 'flex items-center justify-between' }, h('h2', { class: 'font-semibold text-slate-900' }, 'Pérdida reportada'), insigniaEstado(perdida.estado)),
            h(
              'dl',
              { class: 'mt-4 grid gap-4 sm:grid-cols-2' },
              dato('Descripción', perdida.descripcion),
              dato('Categoría', perdida.categoria),
              dato('Zona', perdida.zona_id ? (nombreZona.get(perdida.zona_id) ?? '—') : '—'),
              dato('Fecha aprox.', formatearFecha(perdida.fecha_estimada)),
            ),
          ])
        : tarjeta([h('h2', { class: 'font-semibold text-slate-900' }, 'Pérdida'), h('p', { class: 'mt-2 text-sm text-slate-500' }, 'Sin pérdida asociada.')]),
    ),
    accionesReclamacion(detalle, recargar),
  );
}
