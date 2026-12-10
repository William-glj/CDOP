// GESTOR: revisar reclamaciones (aprobar / rechazar) y confirmar la entrega física.
import { fotoObjeto } from '../components/foto';
import { icono } from '../components/iconos';
import {
  alerta,
  botonConfirmable,
  dato,
  enlaceBoton,
  estadistica,
  h,
  iconoCategoria,
  insigniaEstado,
  mensajeDeError,
  pagina,
  pestanas,
  rejillaEstadisticas,
  tarjeta,
  toast,
  vacio,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { zonasService } from '../services/zonas.service';
import type { HallazgoAdmin, Reclamacion, ReclamacionDetalle } from '../types/entities';
import { formatearFecha, resumir } from '../utils/formato';
import { esImagenSegura } from '../utils/imagen';
import { calcularCoincidenciaCombinada } from '../utils/texto';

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
    {
      class: 'flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-white/50 sm:flex-nowrap sm:px-6',
      'data-testid': 'fila-reclamacion',
      'data-id': reclamacion.id,
    },
    esImagenSegura(hallazgo?.imagen)
      ? h('img', { src: hallazgo!.imagen!, alt: '', loading: 'lazy', class: 'h-12 w-12 shrink-0 rounded-[14px] object-cover shadow-[0_4px_10px_-4px_rgb(60_40_120/0.25)]' })
      : iconoCategoria(hallazgo?.categoria ?? 'Otros'),
    h(
      'div',
      { class: 'min-w-0 flex-1' },
      h('p', { class: 'truncate font-bold text-tinta' }, hallazgo ? hallazgo.descripcion_publica : 'Hallazgo'),
      h(
        'p',
        { class: 'mt-0.5 truncate text-sm text-suave' },
        h('span', { class: 'italic' }, `“${resumir(reclamacion.respuesta_verificacion, 70)}”`),
        ` · ${formatearFecha(reclamacion.creado_en)}`,
      ),
    ),
    h(
      'div',
      { class: 'flex items-center gap-3' },
      insigniaEstado(reclamacion.estado),
      enlaceBoton('Revisar', `/gestor/reclamaciones/${reclamacion.id}`, { pequeno: true, iconoFinal: 'flecha', testid: 'revisar' }),
    ),
  );
}

export async function vistaReclamacionesGestor(ctx: ContextoRuta): Promise<HTMLElement> {
  const [reclamaciones, hallazgos] = await Promise.all([api.reclamaciones.todas(), api.hallazgos.listarAdmin()]);
  const hallazgosPorId = new Map(hallazgos.map((x) => [x.id, x]));
  const parametro = ctx.query.get('estado');
  let filtro: FiltroReclamacion = esFiltro(parametro) ? parametro : 'PENDIENTE';

  const contar = (f: FiltroReclamacion): number => reclamaciones.filter((r) => cumpleFiltro(r, f)).length;

  const lista = h('div');
  const pintar = (): void => {
    const visibles = reclamaciones.filter((r) => cumpleFiltro(r, filtro));
    lista.replaceChildren(
      visibles.length === 0
        ? vacio(filtro === 'PENDIENTE' ? '¡Todo al día! No hay reclamaciones pendientes de revisar.' : 'No hay reclamaciones en este estado.', undefined, 'checkCirculo')
        : h(
            'ul',
            {
              class: 'cristal divide-y divide-tinta/5 overflow-hidden rounded-[22px]',
              'data-testid': 'lista-reclamaciones-admin',
            },
            visibles.map((r) => filaReclamacion(r, hallazgosPorId.get(r.hallazgo_id))),
          ),
    );
  };
  pintar();

  return pagina(
    {
      antetitulo: 'Gestor',
      titulo: 'Reclamaciones',
      subtitulo: 'Comprueba las pruebas de propiedad y gestiona las devoluciones.',
      lateral: rejillaEstadisticas(
        estadistica('reloj', contar('PENDIENTE'), 'Pendientes de revisar', 'ambar'),
        estadistica('mano', contar('POR_ENTREGAR'), 'Aprobadas, por entregar', 'cielo'),
        estadistica('checkCirculo', contar('ENTREGADA'), 'Objetos devueltos', 'marca'),
      ),
    },
    h(
      'div',
      { class: 'space-y-4' },
      pestanas<FiltroReclamacion>(
        FILTROS.map((f) => ({ valor: f.valor, texto: f.texto, cuenta: contar(f.valor) })),
        filtro,
        (valor) => {
          filtro = valor;
          // Se refleja el filtro en la URL sin añadir entradas al historial.
          window.history.replaceState(null, '', `/gestor/reclamaciones?estado=${valor}`);
          pintar();
        },
      ),
      lista,
    ),
  );
}

function indicadorSimilitud(respuesta: string, nota: string, puntosCompatibilidad: number): HTMLElement {
  const desglose = calcularCoincidenciaCombinada(respuesta, nota, puntosCompatibilidad);
  const [color, texto] =
    desglose.total >= 60
      ? ['bg-emerald-500', 'Coincidencia alta']
      : desglose.total >= 30
        ? ['bg-linear-to-r from-[#ffb86b] to-[#ff7eb3]', 'Coincidencia parcial']
        : ['bg-rose-400', 'Coincidencia baja'];
  const barra = h('div', { class: `h-full rounded-full ${color}` });
  barra.style.width = `${Math.max(desglose.total, 3)}%`;
  return h(
    'div',
    { class: 'cristal rounded-[22px] p-5 sm:p-6', 'data-testid': 'similitud' },
    h(
      'div',
      { class: 'flex items-center justify-between gap-3 text-sm' },
      h('span', { class: 'inline-flex items-center gap-1.5 font-bold text-tinta' }, icono('chispa', 'h-4 w-4 text-marca-500'), texto),
      h('span', { class: 'text-3xl font-extrabold tracking-tight text-tinta', 'data-testid': 'porcentaje-total' }, `${desglose.total}%`),
    ),
    h('div', { class: 'mt-3 h-2.5 w-full overflow-hidden rounded-full bg-marca-50' }, barra),
    h(
      'div',
      { class: 'mt-3 space-y-1 text-xs text-suave' },
      h('p', {}, 'Coincidencia por nota privada: ', h('strong', { class: 'font-bold text-tinta' }, `${desglose.notaPrivada}%`)),
      h('p', {}, 'Puntos de compatibilidad del objeto: ', h('strong', { class: 'font-bold text-tinta' }, `${desglose.puntosCompatibilidad} puntos (${desglose.compatibilidad}%)`)),
      h('p', {}, 'Es solo una pista: decide tú.'),
    ),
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

  const texto = (contenido: string): HTMLElement => h('p', { class: 'text-sm leading-relaxed text-suave' }, contenido);
  const botonesAncho = (...botones: HTMLElement[]): HTMLElement => {
    for (const b of botones) b.classList.add('w-full');
    return h('div', { class: 'grid gap-2' }, botones);
  };

  let contenido: Node[];
  if (reclamacion.estado === 'PENDIENTE' && hallazgo.estado === 'EN_CUSTODIA') {
    contenido = [
      texto('Al aprobar, el objeto queda reservado y el resto de reclamaciones pendientes sobre él se rechazan automáticamente.'),
      botonesAncho(
        botonConfirmable('Aprobar', '¿Aprobar? Pulsa otra vez', 'exito', ejecutar(() => api.reclamaciones.aprobar(reclamacion.id), 'Reclamación aprobada'), 'aprobar'),
        botonConfirmable('Rechazar', '¿Rechazar? Pulsa otra vez', 'peligro', ejecutar(() => api.reclamaciones.rechazar(reclamacion.id), 'Reclamación rechazada'), 'rechazar'),
      ),
    ];
  } else if (reclamacion.estado === 'PENDIENTE') {
    contenido = [
      alerta('aviso', 'Este objeto ya está asignado a otra reclamación.'),
      botonesAncho(
        botonConfirmable('Rechazar', '¿Rechazar? Pulsa otra vez', 'peligro', ejecutar(() => api.reclamaciones.rechazar(reclamacion.id), 'Reclamación rechazada'), 'rechazar'),
      ),
    ];
  } else if (reclamacion.estado === 'APROBADA' && !reclamacion.fecha_entrega) {
    contenido = [
      texto('Cuando el cliente recoja el objeto, confirma la entrega. Su pérdida se marcará como resuelta.'),
      botonesAncho(
        botonConfirmable(
          'Confirmar entrega',
          '¿Entregado? Pulsa otra vez',
          'primario',
          ejecutar(() => api.reclamaciones.entregar(reclamacion.id), 'Entrega confirmada'),
          'entregar',
        ),
      ),
    ];
  } else if (reclamacion.fecha_entrega) {
    contenido = [alerta('exito', `Objeto entregado el ${formatearFecha(reclamacion.fecha_entrega)}.`)];
  } else {
    contenido = [alerta('info', 'Reclamación rechazada. No hay acciones pendientes.')];
  }

  // Baldosa oscura que destaca la decisión; se queda fija al hacer scroll en escritorio.
  return h(
    'article',
    { class: 'cristal rounded-[22px] p-6 lg:sticky lg:top-28', 'data-testid': 'acciones-reclamacion' },
    h('p', { class: 'mb-1 inline-flex items-center gap-1.5 text-sm font-semibold text-marca-500' }, icono('check', 'h-3.5 w-3.5'), 'Resolución'),
    h('h2', { class: 'mb-4 text-2xl font-extrabold tracking-tight' }, 'Decisión'),
    h('div', { class: 'space-y-4' }, contenido),
    h('div', { class: 'mt-3 empty:hidden' }, zonaError),
  );
}

function cabeceraFicha(categoria: string, etiqueta: string, titulo: string, insignia: HTMLElement, imagen?: string | null): HTMLElement {
  return h(
    'div',
    {},
    fotoObjeto(imagen, titulo, '-mx-2 -mt-2 mb-4 aspect-[4/3] w-[calc(100%+1rem)] rounded-2xl'),
    h('div', { class: 'flex items-center justify-between gap-3' }, iconoCategoria(categoria), insignia),
    h('p', { class: 'mt-3 text-xs font-bold text-marca-500' }, etiqueta),
    h('h2', { class: 'mt-1 text-lg font-bold leading-snug text-tinta' }, titulo),
  );
}

export async function vistaDetalleReclamacion(ctx: ContextoRuta): Promise<HTMLElement> {
  const detalle = await api.reclamaciones.detalle(ctx.params.id);
  const [zonas] = await Promise.all([zonasService.listar()]);
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const { reclamacion, perdida, hallazgo, reclamante, puntuacionCompatibilidad } = detalle;
  const recargar = (): void => ctx.navegar(`/gestor/reclamaciones/${reclamacion.id}`, { reemplazar: true });

  const comparacion = h(
    'div',
    { class: 'grid gap-3 md:grid-cols-2' },
    tarjeta([
      h(
        'p',
        { class: 'inline-flex flex-wrap items-center gap-1.5 text-xs font-bold text-marca-600' },
        icono('usuario', 'h-3.5 w-3.5'),
        'Respuesta del cliente',
        reclamante
          ? h('span', { class: 'font-semibold text-tinta', 'data-testid': 'nombre-reclamante' }, `· ${reclamante.nombre}`)
          : null,
      ),
      h('p', { class: 'mt-3 text-lg font-bold leading-snug text-tinta', 'data-testid': 'respuesta-cliente' }, reclamacion.respuesta_verificacion),
    ]),
    h(
      'article',
      { class: 'rounded-[22px] bg-orange-50/90 p-5 ring-1 ring-orange-200 sm:p-6' },
      h(
        'p',
        { class: 'inline-flex items-center gap-1.5 text-xs font-bold text-orange-800' },
        icono('candado', 'h-3.5 w-3.5'),
        'Nota privada del gestor',
      ),
      h('p', { class: 'mt-3 text-lg font-bold leading-snug text-orange-950', 'data-testid': 'nota-privada' }, hallazgo.nota_privada),
    ),
  );

  const fichaObjeto = tarjeta([
    cabeceraFicha(hallazgo.categoria, 'Objeto encontrado', hallazgo.descripcion_publica, insigniaEstado(hallazgo.estado), hallazgo.imagen),
    h(
      'dl',
      { class: 'mt-5 grid grid-cols-2 gap-2' },
      dato('Zona', hallazgo.zona_id ? (nombreZona.get(hallazgo.zona_id) ?? '—') : '—'),
      dato('Fecha', formatearFecha(hallazgo.fecha_encuentro)),
    ),
  ]);

  const fichaPerdida = perdida
    ? tarjeta([
        cabeceraFicha(perdida.categoria, 'Pérdida reportada', perdida.descripcion, insigniaEstado(perdida.estado), perdida.imagen),
        h(
          'dl',
          { class: 'mt-5 grid grid-cols-2 gap-2' },
          dato('Zona', perdida.zona_id ? (nombreZona.get(perdida.zona_id) ?? '—') : '—'),
          dato('Fecha aprox.', formatearFecha(perdida.fecha_estimada)),
        ),
      ])
    : tarjeta([
        h('p', { class: 'text-xs font-bold text-marca-500' }, 'Pérdida'),
        h('p', { class: 'mt-2 text-sm text-suave' }, 'Sin pérdida asociada.'),
      ]);

  return pagina(
    {
      antetitulo: `Reclamación recibida el ${formatearFecha(reclamacion.creado_en)}`,
      titulo: 'Revisar reclamación',
      acciones: h(
        'div',
        { class: 'flex items-center gap-3' },
        enlaceBoton('Todas', '/gestor/reclamaciones', { icono: 'atras', variante: 'claro' }),
        insigniaEstado(reclamacion.estado),
      ),
    },
    h(
      'div',
      { class: 'grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_340px]' },
      h(
        'div',
        { class: 'aparecer space-y-3' },
        comparacion,
        indicadorSimilitud(reclamacion.respuesta_verificacion, hallazgo.nota_privada, puntuacionCompatibilidad),
        h('div', { class: 'grid gap-3 md:grid-cols-2' }, fichaObjeto, fichaPerdida),
      ),
      accionesReclamacion(detalle, recargar),
    ),
  );
}
