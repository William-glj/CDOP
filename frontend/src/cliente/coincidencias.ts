// CLIENTE: detalle de una pérdida con sus coincidencias y catálogo de objetos encontrados.
import { fotoObjeto } from '../components/foto';
import { formularioPerdida, formularioReclamacion } from '../components/formularios';
import { icono } from '../components/iconos';
import { tarjetaObjeto } from '../components/objeto';
import {
  boton,
  dato,
  enlace,
  enlaceBoton,
  estadistica,
  h,
  iconoCategoria,
  insigniaEstado,
  metadato,
  pagina,
  pestanas,
  rejillaEstadisticas,
  seccion,
  tarjeta,
  tituloOculto,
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
  const color = puntuacion >= 7 ? 'bg-linear-to-r from-marca-500 to-[#b46cff]' : puntuacion >= 4 ? 'bg-linear-to-r from-[#ffb86b] to-[#ff7eb3]' : 'bg-slate-300';
  const barra = h('div', { class: `h-full rounded-full ${color} transition-[width] duration-700` });
  barra.style.width = `${porcentaje}%`;
  return h(
    'div',
    { class: 'mt-4 rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-inset ring-white', 'data-testid': 'afinidad' },
    h(
      'div',
      { class: 'flex items-center justify-between text-xs' },
      h('span', { class: 'inline-flex items-center gap-1.5 font-bold text-marca-900' }, icono('chispa', 'h-3.5 w-3.5 text-marca-500'), texto),
      h('span', { class: 'font-medium text-suave' }, pluralizar(puntuacion, 'punto', 'puntos')),
    ),
    h('div', { class: 'mt-2 h-2 w-full overflow-hidden rounded-full bg-white' }, barra),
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
  const zonaAccion = h('div', { class: 'flex w-full flex-wrap items-center gap-2' });

  const pintarAccion = (): void => {
    if (hallazgo.estado !== 'EN_CUSTODIA') {
      zonaAccion.replaceChildren(metadato('candado', 'Este objeto ya está asignado a su dueño.'));
    } else if (opciones.yaReclamado) {
      zonaAccion.replaceChildren(
        h(
          'p',
          { class: 'flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm font-medium text-marca-700' },
          icono('checkCirculo', 'h-4 w-4'),
          h('span', {}, 'Ya has enviado una reclamación.'),
          enlace('Ver estado', '/reclamaciones'),
        ),
      );
    } else if (opciones.perdidasAbiertas.length === 0) {
      zonaAccion.replaceChildren(
        h('p', { class: 'text-sm text-suave' }, '¿Es tuyo? Primero ', enlace('reporta tu pérdida', '/perdidas'), '.'),
      );
    } else {
      zonaAccion.replaceChildren(
        boton('Es mío, quiero reclamarlo', {
          pequeno: true,
          icono: 'mano',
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

  return tarjetaObjeto({
    categoria: hallazgo.categoria,
    titulo: hallazgo.descripcion_publica,
    estado: hallazgo.estado,
    imagen: hallazgo.imagen,
    metadatos: [
      metadato('ubicacion', opciones.zonaNombre ?? 'Zona desconocida'),
      metadato('calendario', formatearFecha(hallazgo.fecha_encuentro)),
    ],
    cuerpo: opciones.puntuacion !== undefined ? [barraAfinidad(opciones.puntuacion)] : [],
    pie: [zonaAccion],
    atributos: { 'data-testid': 'tarjeta-hallazgo', 'data-id': hallazgo.id },
  });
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
      tarjeta(
        [
          h(
            'div',
            { class: 'flex flex-wrap items-start gap-4' },
            fotoObjeto(perdida.imagen, perdida.descripcion, 'h-28 w-36 shrink-0 rounded-2xl shadow-cristal') ?? iconoCategoria(perdida.categoria, true),
            h(
              'div',
              { class: 'min-w-0 flex-1' },
              h('p', { class: 'text-xs font-bold text-marca-600' }, `${perdida.categoria} · lo que buscas`),
              h('h2', { class: 'mt-1 text-2xl font-extrabold tracking-tight text-tinta' }, perdida.descripcion),
            ),
            h(
              'div',
              { class: 'flex items-center gap-2' },
              insigniaEstado(perdida.estado),
              abierta
                ? boton('Editar', { variante: 'secundario', pequeno: true, icono: 'editar', alPulsar: pintarEdicion, testid: 'editar-perdida' })
                : null,
            ),
          ),
          h(
            'dl',
            { class: 'mt-6 grid gap-3 sm:grid-cols-3' },
            dato('Fecha aproximada', formatearFecha(perdida.fecha_estimada)),
            dato('Zona', zonaPerdida ?? '—'),
            dato('Reportada el', formatearFecha(perdida.creado_en)),
          ),
        ],
        'p-6 sm:p-7',
      ),
    );
  };

  const pintarEdicion = (): void => {
    zonaResumen.replaceChildren(
      tarjeta(
        [
          h('h2', { class: 'mb-6 text-2xl font-extrabold tracking-tight text-tinta' }, 'Editar pérdida'),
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
        ],
        'animate-entrar p-6 sm:p-8',
      ),
    );
  };

  pintarResumen();

  const reclamar = async (datos: { perdida_id: string; respuesta_verificacion: string }, hallazgoId: string): Promise<void> => {
    await api.reclamaciones.crear({ ...datos, hallazgo_id: hallazgoId });
    toast('Reclamación enviada. El gestor la revisará pronto.');
    ctx.navegar('/reclamaciones');
  };

  const listado = !abierta
    ? vacio('Esta pérdida ya no está abierta, así que no buscamos coincidencias.', undefined, 'checkCirculo')
    : coincidencias.length === 0
      ? vacio(
          'Aún no hay objetos encontrados que se parezcan. Vuelve a mirar más adelante.',
          enlaceBoton('Ver todos los objetos encontrados', '/hallazgos', { iconoFinal: 'flecha' }),
          'buscar',
        )
      : h(
          'div',
          { class: 'aparecer grid gap-3 md:grid-cols-2 xl:grid-cols-3', 'data-testid': 'lista-coincidencias' },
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
      antetitulo: 'Detalle de la pérdida',
      titulo: abierta ? '¿Es alguno de estos?' : 'Pérdida cerrada',
      subtitulo: abierta ? 'Estos son los objetos encontrados que más se parecen a lo que buscas.' : undefined,
      acciones: enlaceBoton('Mis pérdidas', '/perdidas', { icono: 'atras', variante: 'claro' }),
    },
    zonaResumen,
    h(
      'div',
      { class: 'space-y-4' },
      abierta
        ? seccion('Posibles coincidencias', h('span', { class: 'rounded-full bg-white/80 px-3 py-0.5 text-sm font-bold text-marca-700 ring-1 ring-white' }, pluralizar(coincidencias.length, 'resultado', 'resultados')))
        : null,
      listado,
    ),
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
  let categoria = '';

  const lista = h('div', { class: 'aparecer grid gap-3 md:grid-cols-2 xl:grid-cols-3', 'data-testid': 'lista-hallazgos' });
  const buscador = h('input', {
    type: 'search',
    placeholder: 'Buscar: "mochila", "biblioteca"…',
    'aria-label': 'Buscar objetos',
    class:
      'cristal block min-h-12 w-full rounded-2xl py-3 pl-12 pr-5 text-sm font-medium text-tinta ' +
      'placeholder:text-suave focus:outline-none focus:ring-2 focus:ring-marca-500',
  });

  const pintar = (): void => {
    const visibles = filtrarHallazgos(enCustodia, categoria, buscador.value);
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
        : [
            h(
              'div',
              { class: 'md:col-span-2 xl:col-span-3' },
              vacio(enCustodia.length === 0 ? 'Ahora mismo no hay objetos en custodia.' : 'Ningún objeto coincide con la búsqueda.', undefined, 'buscar'),
            ),
          ]),
    );
  };

  // Solo se ofrecen las categorías que tienen algún objeto.
  const categoriasPresentes = CATEGORIAS.filter((c) => enCustodia.some((x) => x.categoria === c));
  const filtros = pestanas<string>(
    [
      { valor: '', texto: 'Todas', cuenta: enCustodia.length },
      ...categoriasPresentes.map((c) => ({ valor: c, texto: c, cuenta: enCustodia.filter((x) => x.categoria === c).length })),
    ],
    '',
    (valor) => {
      categoria = valor;
      pintar();
    },
  );

  buscador.addEventListener('input', pintar);
  pintar();

  return pagina(
    {
      antetitulo: 'Cliente',
      titulo: 'Objetos encontrados',
      subtitulo: 'Todo lo que el gestor tiene en custodia. Los detalles que identifican al dueño se mantienen en privado.',
      lateral: rejillaEstadisticas(
        estadistica('caja', enCustodia.length, 'En custodia ahora', 'cielo'),
        estadistica('etiqueta', abiertas.length, 'Tus pérdidas abiertas', 'ambar'),
        estadistica('portapapeles', reclamados.size, 'Ya reclamados por ti', 'marca'),
      ),
    },
    h(
      'div',
      { class: 'space-y-3' },
      h(
        'div',
        { class: 'relative max-w-xl' },
        h('span', { class: 'pointer-events-none absolute inset-y-0 left-4 flex items-center text-marca-500' }, icono('buscar', 'h-4 w-4')),
        buscador,
      ),
      filtros,
    ),
    h('section', {}, tituloOculto('Objetos en custodia'), lista),
  );
}
