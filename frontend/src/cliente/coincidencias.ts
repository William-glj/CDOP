// CLIENTE: detalle de una pérdida con sus coincidencias y catálogo de objetos encontrados.
import { formularioPerdida, formularioReclamacion } from '../components/formularios';
import {
  boton,
  dato,
  enlace,
  h,
  insigniaEstado,
  pagina,
  tarjeta,
  toast,
  vacio,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { obtenerEntidadActiva } from '../core/state';
import { zonasService } from '../services/zonas.service';
import type { HallazgoPublico, Perdida, Reclamacion } from '../types/entities';
import { CATEGORIAS } from '../utils/catalogos';
import { formatearFecha, pluralizar } from '../utils/formato';
import { normalizarTexto } from '../utils/texto';

/** Puntuación máxima orientativa del motor de coincidencias (categoría + zona + fecha + palabras). */
const PUNTUACION_REFERENCIA = 10;

export function nivelAfinidad(puntuacion: number): { texto: string; porcentaje: number } {
  const porcentaje = Math.min(100, Math.round((puntuacion / PUNTUACION_REFERENCIA) * 100));
  const texto = puntuacion >= 7 ? 'Muy probable' : puntuacion >= 4 ? 'Probable' : 'Posible';
  return { texto, porcentaje };
}

function barraAfinidad(puntuacion: number): HTMLElement {
  const { texto, porcentaje } = nivelAfinidad(puntuacion);
  const barra = h('div', { class: 'h-full rounded-full bg-indigo-500' });
  barra.style.width = `${porcentaje}%`;
  return h(
    'div',
    { class: 'mt-3', 'data-testid': 'afinidad' },
    h(
      'div',
      { class: 'flex justify-between text-xs text-slate-500' },
      h('span', {}, `Afinidad: ${texto}`),
      h('span', {}, pluralizar(puntuacion, 'punto', 'puntos')),
    ),
    h('div', { class: 'mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100' }, barra),
  );
}

/** Tarjeta de hallazgo (vista pública) con el botón para reclamarlo. */
function tarjetaHallazgo(opciones: {
  hallazgo: HallazgoPublico;
  zonaNombre: string | null;
  puntuacion?: number;
  perdidasAbiertas: Perdida[];
  yaReclamado: boolean;
  alReclamar: (datos: { perdida_id: string; respuesta_verificacion: string }) => Promise<void>;
}): HTMLElement {
  const { hallazgo } = opciones;
  const zonaAccion = h('div', { class: 'mt-4' });

  const pintarAccion = (): void => {
    if (hallazgo.estado !== 'EN_CUSTODIA') {
      zonaAccion.replaceChildren(h('p', { class: 'text-sm text-slate-500' }, 'Este objeto ya está asignado a su dueño.'));
    } else if (opciones.yaReclamado) {
      zonaAccion.replaceChildren(
        h('p', { class: 'text-sm text-emerald-700' }, 'Ya has enviado una reclamación. ', enlace('Ver estado', '/reclamaciones')),
      );
    } else if (opciones.perdidasAbiertas.length === 0) {
      zonaAccion.replaceChildren(
        h('p', { class: 'text-sm text-slate-500' }, '¿Es tuyo? Primero ', enlace('reporta tu pérdida', '/perdidas'), '.'),
      );
    } else {
      zonaAccion.replaceChildren(
        boton('Es mío, quiero reclamarlo', {
          pequeno: true,
          testid: 'reclamar',
          alPulsar: () => {
            zonaAccion.replaceChildren(
              formularioReclamacion({
                perdidas: opciones.perdidasAbiertas,
                alCancelar: pintarAccion,
                alEnviar: (datos) => opciones.alReclamar(datos),
              }),
            );
            zonaAccion.querySelector('textarea')?.focus();
          },
        }),
      );
    }
  };
  pintarAccion();

  return tarjeta(
    [
      h(
        'div',
        { class: 'flex items-start justify-between gap-3' },
        h(
          'div',
          {},
          h('p', { class: 'text-xs font-medium uppercase tracking-wide text-indigo-600' }, hallazgo.categoria),
          h('h3', { class: 'mt-1 font-semibold text-slate-900' }, hallazgo.descripcion_publica),
        ),
        insigniaEstado(hallazgo.estado),
      ),
      h(
        'p',
        { class: 'mt-2 text-sm text-slate-500' },
        `Encontrado${opciones.zonaNombre ? ` en ${opciones.zonaNombre}` : ''} el ${formatearFecha(hallazgo.fecha_encuentro)}`,
      ),
      opciones.puntuacion !== undefined ? barraAfinidad(opciones.puntuacion) : null,
      zonaAccion,
    ],
    '',
    { 'data-testid': 'tarjeta-hallazgo', 'data-id': hallazgo.id },
  );
}

function hallazgosReclamados(reclamaciones: Reclamacion[], perdidaId?: string): Set<string> {
  return new Set(
    reclamaciones.filter((r) => !perdidaId || r.perdida_id === perdidaId).map((r) => r.hallazgo_id),
  );
}

export async function vistaDetallePerdida(ctx: ContextoRuta): Promise<HTMLElement> {
  if (!obtenerEntidadActiva()) {
    ctx.navegar('/entidades', { reemplazar: true });
    return h('div');
  }

  const perdidaId = ctx.params.id;
  const [perdida, reclamaciones, zonas] = await Promise.all([
    api.perdidas.obtener(perdidaId),
    api.reclamaciones.mias(),
    zonasService.listar(),
  ]);
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const abierta = perdida.estado === 'ABIERTA';
  const coincidencias = abierta ? await api.coincidencias.paraPerdida(perdidaId) : [];
  const reclamados = hallazgosReclamados(reclamaciones, perdidaId);
  const zonaPerdida = nombreZona.get(perdida.zona_id ?? '') ?? null;

  const zonaResumen = h('div');
  const pintarResumen = (): void => {
    zonaResumen.replaceChildren(
      tarjeta([
        h(
          'div',
          { class: 'flex flex-wrap items-start justify-between gap-3' },
          h('h2', { class: 'font-semibold text-slate-900' }, perdida.descripcion),
          h(
            'div',
            { class: 'flex items-center gap-2' },
            insigniaEstado(perdida.estado),
            abierta ? boton('Editar', { variante: 'secundario', pequeno: true, alPulsar: pintarEdicion, testid: 'editar-perdida' }) : null,
          ),
        ),
        h(
          'dl',
          { class: 'mt-4 grid gap-4 sm:grid-cols-3' },
          dato('Categoría', perdida.categoria),
          dato('Fecha aproximada', formatearFecha(perdida.fecha_estimada)),
          dato('Zona', zonaPerdida ?? '—'),
        ),
      ]),
    );
  };

  const pintarEdicion = (): void => {
    zonaResumen.replaceChildren(
      tarjeta([
        h('h2', { class: 'mb-4 font-semibold text-slate-900' }, 'Editar pérdida'),
        formularioPerdida({
          zonas,
          inicial: perdida,
          textoBoton: 'Guardar cambios',
          alCancelar: pintarResumen,
          alEnviar: async (datos) => {
            await api.perdidas.editar(perdida.id, datos);
            toast('Cambios guardados');
            ctx.navegar(`/perdidas/${perdida.id}`, { reemplazar: true });
          },
        }),
      ]),
    );
  };

  pintarResumen();

  const reclamar = async (datos: { perdida_id: string; respuesta_verificacion: string }, hallazgoId: string): Promise<void> => {
    await api.reclamaciones.crear({ ...datos, hallazgo_id: hallazgoId });
    toast('Reclamación enviada. El gestor la revisará pronto.');
    ctx.navegar('/reclamaciones');
  };

  const listado = !abierta
    ? vacio('Esta pérdida ya no está abierta, así que no buscamos coincidencias.')
    : coincidencias.length === 0
      ? vacio('Aún no hay objetos encontrados que se parezcan. Vuelve a mirar más adelante.', enlace('Ver todos los objetos encontrados', '/hallazgos'))
      : h(
          'div',
          { class: 'grid gap-4 md:grid-cols-2', 'data-testid': 'lista-coincidencias' },
          coincidencias.map((c) =>
            tarjetaHallazgo({
              hallazgo: c.hallazgo,
              zonaNombre: nombreZona.get(c.hallazgo.zona_id ?? '') ?? null,
              puntuacion: c.puntuacion,
              perdidasAbiertas: [perdida],
              yaReclamado: reclamados.has(c.hallazgo.id),
              alReclamar: (datos) => reclamar(datos, c.hallazgo.id),
            }),
          ),
        );

  return pagina(
    {
      titulo: 'Detalle de la pérdida',
      subtitulo: abierta ? 'Estos son los objetos encontrados que más se parecen a lo que buscas.' : undefined,
      acciones: enlace('← Volver a mis pérdidas', '/perdidas'),
    },
    zonaResumen,
    abierta
      ? h('h2', { class: 'text-lg font-semibold text-slate-900' }, `Posibles coincidencias (${coincidencias.length})`)
      : null,
    listado,
  );
}

/** Filtra hallazgos por categoría y texto libre (sin tildes ni mayúsculas). */
export function filtrarHallazgos(hallazgos: HallazgoPublico[], categoria: string, busqueda: string): HallazgoPublico[] {
  const termino = normalizarTexto(busqueda.trim());
  return hallazgos.filter((hallazgo) => {
    if (categoria && hallazgo.categoria !== categoria) return false;
    if (!termino) return true;
    return normalizarTexto(`${hallazgo.descripcion_publica} ${hallazgo.categoria}`).includes(termino);
  });
}

export async function vistaCatalogoHallazgos(ctx: ContextoRuta): Promise<HTMLElement> {
  if (!obtenerEntidadActiva()) {
    ctx.navegar('/entidades', { reemplazar: true });
    return h('div');
  }

  const [hallazgos, perdidas, reclamaciones, zonas] = await Promise.all([
    api.hallazgos.listarPublicos(),
    api.perdidas.listar(),
    api.reclamaciones.mias(),
    zonasService.listar(),
  ]);
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const enCustodia = hallazgos.filter((x) => x.estado === 'EN_CUSTODIA');
  const abiertas = perdidas.filter((p) => p.estado === 'ABIERTA');
  const reclamados = hallazgosReclamados(reclamaciones);

  const lista = h('div', { class: 'grid gap-4 md:grid-cols-2 lg:grid-cols-3', 'data-testid': 'lista-hallazgos' });
  const buscador = h('input', {
    type: 'search',
    placeholder: 'Buscar: "mochila", "biblioteca"…',
    'aria-label': 'Buscar objetos',
    class: 'w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 sm:w-72',
  });
  const filtroCategoria = h(
    'select',
    { 'aria-label': 'Filtrar por categoría', class: 'rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300' },
    h('option', { value: '' }, 'Todas las categorías'),
    CATEGORIAS.map((c) => h('option', { value: c }, c)),
  );

  const pintar = (): void => {
    const visibles = filtrarHallazgos(enCustodia, filtroCategoria.value, buscador.value);
    lista.replaceChildren(
      ...(visibles.length > 0
        ? visibles.map((hallazgo) =>
            tarjetaHallazgo({
              hallazgo,
              zonaNombre: nombreZona.get(hallazgo.zona_id ?? '') ?? null,
              perdidasAbiertas: abiertas,
              yaReclamado: reclamados.has(hallazgo.id),
              alReclamar: async (datos) => {
                await api.reclamaciones.crear({ ...datos, hallazgo_id: hallazgo.id });
                toast('Reclamación enviada. El gestor la revisará pronto.');
                ctx.navegar('/reclamaciones');
              },
            }),
          )
        : [vacio(enCustodia.length === 0 ? 'Ahora mismo no hay objetos en custodia.' : 'Ningún objeto coincide con la búsqueda.')]),
    );
  };

  buscador.addEventListener('input', pintar);
  filtroCategoria.addEventListener('change', pintar);
  pintar();

  return pagina(
    {
      titulo: 'Objetos encontrados',
      subtitulo: `${pluralizar(enCustodia.length, 'objeto', 'objetos')} en custodia de tu centro. Los detalles que identifican al dueño no se muestran.`,
    },
    h('div', { class: 'flex flex-wrap gap-3' }, buscador, filtroCategoria),
    lista,
  );
}
