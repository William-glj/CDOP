// CLIENTE: estado de sus reclamaciones.
import { dato, enlace, h, insigniaEstado, pagina, tarjeta, vacio } from '../components/ui';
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
    reclamacion.estado === 'APROBADA' ? 'text-emerald-700' : reclamacion.estado === 'RECHAZADA' ? 'text-rose-700' : 'text-slate-600';

  return tarjeta(
    [
      h(
        'div',
        { class: 'flex items-start justify-between gap-3' },
        h(
          'div',
          {},
          h('p', { class: 'text-xs font-medium uppercase tracking-wide text-indigo-600' }, hallazgo?.categoria ?? 'Objeto'),
          h('h2', { class: 'mt-1 font-semibold text-slate-900' }, hallazgo?.descripcion_publica ?? 'Objeto encontrado'),
        ),
        insigniaEstado(reclamacion.estado),
      ),
      h('p', { class: `mt-2 text-sm font-medium ${colorMensaje}`, 'data-testid': 'mensaje-estado' }, mensajeEstadoReclamacion(reclamacion)),
      h(
        'dl',
        { class: 'mt-4 grid gap-4 sm:grid-cols-3' },
        dato('Tu pérdida', perdida ? enlace(resumir(perdida.descripcion, 40), `/perdidas/${perdida.id}`) : '—'),
        dato('Tu prueba', resumir(reclamacion.respuesta_verificacion, 60)),
        dato('Enviada', formatearFecha(reclamacion.creado_en)),
      ),
    ],
    '',
    { 'data-testid': 'tarjeta-reclamacion', 'data-id': reclamacion.id },
  );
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
    { titulo: 'Mis reclamaciones', subtitulo: 'Sigue aquí el estado de los objetos que has reclamado.' },
    reclamaciones.length === 0
      ? vacio('Aún no has reclamado ningún objeto.', enlace('Ver objetos encontrados', '/hallazgos'))
      : h(
          'div',
          { class: 'grid gap-4', 'data-testid': 'lista-reclamaciones' },
          reclamaciones.map((r) => tarjetaReclamacion(r, hallazgos.get(r.hallazgo_id), perdidasPorId.get(r.perdida_id ?? ''))),
        ),
  );
}
