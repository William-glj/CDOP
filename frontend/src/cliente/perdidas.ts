// CLIENTE: listado de sus pérdidas, alta de nuevas y cierre.
import { formularioPerdida } from '../components/formularios';
import {
  boton,
  botonConfirmable,
  chip,
  claseBoton,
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
import type { Perdida } from '../types/entities';
import { formatearFecha } from '../utils/formato';

export function tarjetaPerdida(
  perdida: Perdida,
  zonaNombre: (zonaId: string | null) => string | null,
  alCerrar: (p: Perdida) => Promise<void>,
): HTMLElement {
  const zona = zonaNombre(perdida.zona_id);
  return tarjeta(
    [
      h(
        'div',
        { class: 'flex items-start justify-between gap-3' },
        h(
          'div',
          {},
          h('p', { class: 'text-xs font-medium uppercase tracking-wide text-indigo-600' }, perdida.categoria),
          h('h2', { class: 'mt-1 font-semibold text-slate-900' }, perdida.descripcion),
        ),
        insigniaEstado(perdida.estado),
      ),
      h(
        'p',
        { class: 'mt-3 text-sm text-slate-500' },
        perdida.fecha_estimada ? `Perdido hacia el ${formatearFecha(perdida.fecha_estimada)}` : 'Fecha desconocida',
      ),
      zona ? h('div', { class: 'mt-2 flex flex-wrap gap-1' }, chip(zona)) : null,
      h(
        'div',
        { class: 'mt-4 flex flex-wrap gap-2' },
        h(
          'a',
          { href: `/perdidas/${perdida.id}`, class: claseBoton('secundario', true), 'data-testid': 'ver-perdida' },
          perdida.estado === 'ABIERTA' ? 'Ver coincidencias' : 'Ver detalle',
        ),
        perdida.estado === 'ABIERTA'
          ? botonConfirmable('Ya no lo busco', '¿Cerrar? Pulsa otra vez', 'fantasma', () => alCerrar(perdida), 'cerrar-perdida')
          : null,
      ),
    ],
    '',
    { 'data-testid': 'tarjeta-perdida', 'data-id': perdida.id },
  );
}

export async function vistaMisPerdidas(ctx: ContextoRuta): Promise<HTMLElement> {
  if (!obtenerEntidadActiva()) {
    ctx.navegar('/entidades', { reemplazar: true });
    return h('div');
  }

  const zonas = await zonasService.listar();
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const zonaNombre = (zonaId: string | null): string | null => (zonaId ? (nombreZona.get(zonaId) ?? null) : null);

  const lista = h('div', { class: 'grid gap-4 md:grid-cols-2', 'data-testid': 'lista-perdidas' });
  const zonaFormulario = h('div');

  const recargar = async (): Promise<void> => {
    const actuales = await api.perdidas.listar();
    const abiertas = actuales.filter((p) => p.estado === 'ABIERTA');
    const resto = actuales.filter((p) => p.estado !== 'ABIERTA');
    lista.replaceChildren(
      ...(actuales.length > 0
        ? [...abiertas, ...resto].map((p) => tarjetaPerdida(p, zonaNombre, cerrar))
        : [vacio('Todavía no has reportado ninguna pérdida.', botonNueva())]),
    );
  };

  const cerrar = async (perdida: Perdida): Promise<void> => {
    try {
      await api.perdidas.cerrar(perdida.id);
      toast('Pérdida cerrada');
      await recargar();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo cerrar', 'error');
    }
  };

  const mostrarFormulario = (): void => {
    zonaFormulario.replaceChildren(
      tarjeta([
        h('h2', { class: 'mb-4 font-semibold text-slate-900' }, 'Reportar una pérdida'),
        formularioPerdida({
          zonas,
          textoBoton: 'Guardar pérdida',
          alCancelar: () => zonaFormulario.replaceChildren(),
          alEnviar: async (datos) => {
            await api.perdidas.crear(datos);
            toast('Pérdida registrada. Te mostraremos los objetos que se parezcan.');
            zonaFormulario.replaceChildren();
            await recargar();
          },
        }),
      ]),
    );
    zonaFormulario.querySelector('select')?.focus();
  };

  const botonNueva = (): HTMLButtonElement =>
    boton('+ Reportar pérdida', { alPulsar: mostrarFormulario, testid: 'nueva-perdida' });

  await recargar();

  return pagina(
    {
      titulo: 'Mis pérdidas',
      subtitulo: 'Reporta lo que has perdido y revisa si hay algo parecido en tu centro.',
      acciones: botonNueva(),
    },
    zonaFormulario,
    lista,
  );
}
