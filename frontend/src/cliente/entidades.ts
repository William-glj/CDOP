// CLIENTE: selector de entidad activa (centro, gimnasio, etc.).
import { boton, h, pagina, tarjeta, vacio } from '../components/ui';
import type { ContextoRuta } from '../core/router';
import { guardarEntidadActiva, obtenerEntidadActiva } from '../core/state';
import { entidadesService } from '../services/entidades.service';
import type { EntidadPublica } from '../types/entities';

export async function vistaSelectorEntidad(ctx: ContextoRuta): Promise<HTMLElement> {
  const entidades = await entidadesService.activas();
  const actual = obtenerEntidadActiva();

  const elegir = (entidad: EntidadPublica): void => {
    guardarEntidadActiva({ id: entidad.id, nombre: entidad.nombre });
    ctx.navegar('/perdidas', { reemplazar: true });
  };

  const tarjetaEntidad = (entidad: EntidadPublica): HTMLElement =>
    tarjeta(
      [
        h('p', { class: 'text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800' }, entidad.tipo),
        h('h2', { class: 'mt-1 text-xl font-semibold text-marca-800' }, entidad.nombre),
        h('p', { class: 'mt-1 text-sm text-slate-500' }, entidad.slug),
        h(
          'div',
          { class: 'mt-4' },
          boton(actual?.id === entidad.id ? 'Continuar aquí' : 'Entrar', {
            alPulsar: () => elegir(entidad),
            testid: `elegir-entidad-${entidad.id}`,
            iconoFinal: 'flecha',
          }),
        ),
      ],
      'flex flex-col transition-colors duration-200 hover:border-marca-300',
      { 'data-testid': 'tarjeta-entidad', 'data-id': entidad.id },
    );

  return pagina(
    {
      antetitulo: 'Cliente',
      titulo: 'Elige tu centro',
      subtitulo: 'Selecciona la entidad donde quieres reportar o buscar objetos.',
    },
    entidades.length === 0
      ? vacio('Todavía no tienes ninguna entidad asignada. Contacta con tu organización para que te den acceso.', undefined, 'caja')
      : h(
          'div',
          { class: 'aparecer grid gap-3 md:grid-cols-2 lg:grid-cols-3', 'data-testid': 'lista-entidades' },
          entidades.map(tarjetaEntidad),
        ),
  );
}
