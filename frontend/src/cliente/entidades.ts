// CLIENTE: selector de entidad activa (centro, gimnasio, etc.) y alta en un
// centro nuevo con su código de invitación.
import { boton, h, pagina, tarjeta, vacio } from '../components/ui';
import type { ContextoRuta } from '../core/router';
import { guardarEntidadActiva, obtenerEntidadActiva } from '../core/state';
import { entidadesService } from '../services/entidades.service';
import type { EntidadPublica } from '../types/entities';
import { entrarEnCentro, formularioCodigo } from './unirse';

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
        h('p', { class: 'text-xs font-bold text-marca-600' }, entidad.tipo),
        h('h2', { class: 'mt-0.5 text-lg font-extrabold tracking-tight' }, entidad.nombre),
        h('p', { class: 'mt-1 text-sm text-suave' }, entidad.slug),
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

  const unirse = tarjeta(
    [
      h('h2', { class: 'text-lg font-extrabold tracking-tight' }, entidades.length === 0 ? 'Únete a tu centro' : '¿Falta tu centro?'),
      h(
        'p',
        { class: 'mt-1 mb-4 text-sm font-medium text-suave' },
        'Escanea el QR del cartel de tu centro o escribe aquí su código para unirte.',
      ),
      formularioCodigo((entidad) => entrarEnCentro(ctx, entidad, '/perdidas')),
    ],
    '',
    { 'data-testid': 'tarjeta-unirse' },
  );

  if (entidades.length === 0) {
    return pagina(
      {
        antetitulo: 'Cliente',
        titulo: 'Elige tu centro',
        subtitulo: 'Todavía no perteneces a ningún centro. Únete con su código para empezar.',
      },
      vacio('Aún no formas parte de ningún centro', undefined, 'caja'),
      unirse,
    );
  }

  return pagina(
    {
      antetitulo: 'Cliente',
      titulo: 'Elige tu centro',
      subtitulo: 'Selecciona la entidad donde quieres reportar o buscar objetos.',
    },
    h('div', { class: 'aparecer grid gap-3 md:grid-cols-2 lg:grid-cols-3', 'data-testid': 'lista-entidades' }, entidades.map(tarjetaEntidad)),
    unirse,
  );
}
