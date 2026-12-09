// CLIENTE: estado de sus reclamaciones, con una línea de progreso por reclamación.
import { icono } from '../components/iconos';
import type { NombreIcono } from '../components/iconos';
import { tarjetaObjeto } from '../components/objeto';
import { enlace, enlaceBoton, estadistica, h, metadato, pagina, rejillaEstadisticas, vacio } from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { obtenerEntidadActiva } from '../core/state';
import type { HallazgoPublico, Perdida, Reclamacion } from '../types/entities';
import { formatearFecha, resumir } from '../utils/formato';

export function mensajeEstadoReclamacion(reclamacion: Reclamacion): string {
  if (reclamacion.fecha_entrega) {
    return `Recogido el ${formatearFecha(reclamacion.fecha_entrega)}. ¡Caso resuelto!`;
  }
  switch (reclamacion.estado) {
    case 'PENDIENTE':
      return 'El gestor está comprobando tu prueba de propiedad.';
    case 'APROBADA':
      return 'Aprobada: pasa por el mostrador a recoger tu objeto.';
    case 'RECHAZADA':
      return 'No se ha podido verificar que el objeto sea tuyo.';
  }
}

type EstadoPaso = 'hecho' | 'actual' | 'pendiente' | 'fallido';

/** Estado de los tres pasos: enviada → verificada → recogida. */
export function pasosReclamacion(reclamacion: Reclamacion): [EstadoPaso, EstadoPaso, EstadoPaso] {
  if (reclamacion.fecha_entrega) return ['hecho', 'hecho', 'hecho'];
  if (reclamacion.estado === 'APROBADA') return ['hecho', 'hecho', 'actual'];
  if (reclamacion.estado === 'RECHAZADA') return ['hecho', 'fallido', 'pendiente'];
  return ['hecho', 'actual', 'pendiente'];
}

const ESTILO_PASO: Record<EstadoPaso, { circulo: string; texto: string; icono: NombreIcono | null }> = {
  hecho: { circulo: 'bg-marca-600 text-white', texto: 'text-tinta', icono: 'check' },
  actual: { circulo: 'bg-linear-135 from-[#ffb86b] to-[#ff7eb3] text-white ring-4 ring-white/80', texto: 'text-tinta', icono: 'reloj' },
  pendiente: { circulo: 'bg-white/70 text-suave ring-1 ring-tinta/10', texto: 'text-suave', icono: null },
  fallido: { circulo: 'bg-rose-500 text-white', texto: 'text-rose-700', icono: 'cerrar' },
};

function lineaProgreso(reclamacion: Reclamacion): HTMLElement {
  const estados = pasosReclamacion(reclamacion);
  const nombres = ['Enviada', reclamacion.estado === 'RECHAZADA' ? 'No verificada' : 'Verificada', 'Recogida'];
  return h(
    'ol',
    { class: 'mt-5 grid grid-cols-3', 'aria-label': 'Progreso de la reclamación' },
    estados.map((estado, i) => {
      const estilo = ESTILO_PASO[estado];
      return h(
        'li',
        { class: 'relative flex flex-col items-center text-center' },
        i > 0
          ? h('span', {
              class: `absolute right-1/2 top-4 h-1 w-full -translate-y-1/2 rounded-full ${estado === 'pendiente' ? 'bg-marca-100' : 'bg-marca-500'}`,
              'aria-hidden': 'true',
            })
          : null,
        h(
          'span',
          { class: `relative z-10 grid h-8 w-8 place-items-center rounded-full text-xs font-bold ${estilo.circulo}` },
          estilo.icono ? icono(estilo.icono, 'h-3.5 w-3.5') : String(i + 1),
        ),
        h('span', { class: `mt-2 text-xs font-medium ${estilo.texto}` }, nombres[i]),
      );
    }),
  );
}

async function hallazgosPorId(ids: string[]): Promise<Map<string, HallazgoPublico>> {
  const resultados = await Promise.allSettled(ids.map((id) => api.hallazgos.obtenerPublico(id)));
  const mapa = new Map<string, HallazgoPublico>();
  for (const resultado of resultados) {
    if (resultado.status === 'fulfilled') mapa.set(resultado.value.id, resultado.value);
  }
  return mapa;
}

function tarjetaReclamacion(reclamacion: Reclamacion, hallazgo?: HallazgoPublico, perdida?: Perdida): HTMLElement {
  const colorMensaje =
    reclamacion.estado === 'RECHAZADA'
      ? 'bg-rose-50 text-rose-800'
      : reclamacion.estado === 'APROBADA' && !reclamacion.fecha_entrega
        ? 'bg-[#fff0e0] text-amber-900'
        : reclamacion.fecha_entrega
          ? 'bg-emerald-100 text-emerald-900'
          : 'bg-marca-50 text-marca-900';

  return tarjetaObjeto({
    categoria: hallazgo?.categoria ?? 'Objeto',
    titulo: hallazgo?.descripcion_publica ?? 'Objeto encontrado',
    estado: reclamacion.estado,
    imagen: hallazgo?.imagen,
    metadatos: [
      metadato('calendario', `Enviada el ${formatearFecha(reclamacion.creado_en)}`),
      perdida ? metadato('etiqueta', enlace(resumir(perdida.descripcion, 40), `/perdidas/${perdida.id}`)) : null,
    ],
    cuerpo: [
      lineaProgreso(reclamacion),
      h('p', { class: `mt-5 rounded-2xl px-4 py-3 text-sm font-semibold ${colorMensaje}`, 'data-testid': 'mensaje-estado' }, mensajeEstadoReclamacion(reclamacion)),
    ],
    pie: [
      h(
        'p',
        { class: 'flex min-w-0 items-start gap-2 text-sm text-suave' },
        icono('candado', 'mt-0.5 h-4 w-4 text-marca-400'),
        h('span', {}, 'Tu prueba: ', h('span', { class: 'italic text-suave' }, `“${resumir(reclamacion.respuesta_verificacion, 80)}”`)),
      ),
    ],
    atributos: { 'data-testid': 'tarjeta-reclamacion', 'data-id': reclamacion.id },
  });
}

export async function vistaMisReclamaciones(ctx: ContextoRuta): Promise<HTMLElement> {
  if (!obtenerEntidadActiva()) {
    ctx.navegar('/entidades', { reemplazar: true });
    return h('div');
  }

  const [reclamaciones, perdidas] = await Promise.all([api.reclamaciones.mias(), api.perdidas.listar()]);
  const hallazgos = await hallazgosPorId([...new Set(reclamaciones.map((r) => r.hallazgo_id))]);
  const perdidasPorId = new Map(perdidas.map((p) => [p.id, p]));

  return pagina(
    {
      antetitulo: 'Cliente',
      titulo: 'Mis reclamaciones',
      subtitulo: 'Sigue aquí el estado de los objetos que has reclamado.',
      lateral: rejillaEstadisticas(
        estadistica('reloj', reclamaciones.filter((r) => r.estado === 'PENDIENTE').length, 'En revisión', 'ambar'),
        estadistica('mano', reclamaciones.filter((r) => r.estado === 'APROBADA' && !r.fecha_entrega).length, 'Listas para recoger', 'cielo'),
        estadistica('checkCirculo', reclamaciones.filter((r) => r.fecha_entrega).length, 'Recuperados', 'marca'),
      ),
    },
    reclamaciones.length === 0
      ? vacio('Aún no has reclamado ningún objeto.', enlaceBoton('Ver objetos encontrados', '/hallazgos', { iconoFinal: 'flecha' }), 'portapapeles')
      : h(
          'div',
          { class: 'aparecer grid gap-3 md:grid-cols-2 xl:grid-cols-3', 'data-testid': 'lista-reclamaciones' },
          reclamaciones.map((r) => tarjetaReclamacion(r, hallazgos.get(r.hallazgo_id), perdidasPorId.get(r.perdida_id ?? ''))),
        ),
  );
}
