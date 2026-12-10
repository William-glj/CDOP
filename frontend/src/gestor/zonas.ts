// GESTOR: gestión de las zonas de su entidad (lugares de pérdida/encuentro).
import {
  alerta,
  boton,
  botonConfirmable,
  campo,
  chip,
  conCarga,
  h,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  pagina,
  tarjeta,
  toast,
  vacio,
  valorCampo,
} from '../components/ui';
import type { ContextoRuta } from '../core/router';
import { zonasService } from '../services/zonas.service';
import type { Zona, ZonaInput } from '../types/entities';

function tarjetaZona(zona: Zona, alToggle: () => Promise<void>): HTMLElement {
  return tarjeta(
    [
      h(
        'div',
        { class: 'flex items-start justify-between gap-3' },
        h(
          'div',
          {},
          h('h2', { class: 'font-semibold text-slate-900' }, zona.nombre),
          h('p', { class: 'mt-1 text-sm text-suave' }, zona.descripcion ?? 'Sin descripción'),
        ),
        zona.activa ? chip('Activa') : h('span', { class: 'inline-flex rounded-full bg-slate-200/70 px-2.5 py-1 text-xs font-bold text-suave' }, 'Inactiva'),
      ),
      h(
        'div',
        { class: 'mt-4 flex gap-2' },
        botonConfirmable(
          zona.activa ? 'Desactivar' : 'Activar',
          '¿Confirmar? Pulsa otra vez',
          zona.activa ? 'peligro' : 'exito',
          alToggle,
          `toggle-zona-${zona.id}`,
        ),
      ),
    ],
    '',
    { 'data-testid': 'tarjeta-zona', 'data-id': zona.id },
  );
}

export async function vistaZonasGestor(_ctx: ContextoRuta): Promise<HTMLElement> {
  let zonas = await zonasService.listar();

  const lista = h('div', { class: 'grid gap-4 md:grid-cols-2', 'data-testid': 'lista-zonas' });
  const zonaFormulario = h('div');
  const zonaError = h('div');

  const pintar = (): void => {
    lista.replaceChildren(
      ...(zonas.length > 0
        ? zonas.map((zona) =>
            tarjetaZona(zona, async () => {
              try {
                if (zona.activa) {
                  await zonasService.desactivar(zona.id);
                  toast('Zona desactivada');
                } else {
                  await zonasService.activar(zona.id);
                  toast('Zona activada');
                }
                zonas = await zonasService.listar();
                pintar();
              } catch (error) {
                toast(mensajeDeError(error), 'error');
              }
            }),
          )
        : [vacio('Todavía no hay zonas. Crea la primera para poder ubicar los objetos.')]),
    );
  };

  const mostrarFormulario = (): void => {
    const enviar = boton('Crear zona', { tipo: 'submit', testid: 'guardar-zona', icono: 'check' });
    const form = h(
      'form',
      { class: 'space-y-4', novalidate: true, 'data-testid': 'form-zona' },
      campo({ etiqueta: 'Nombre', nombre: 'nombre', placeholder: 'Ej.: Biblioteca' }),
      campo({ etiqueta: 'Descripción (opcional)', nombre: 'descripcion', placeholder: 'Ej.: Planta baja, ala este' }),
      zonaError,
      h('div', { class: 'flex justify-end gap-2 border-t border-tinta/10 pt-5' }, boton('Cancelar', { variante: 'fantasma', alPulsar: () => zonaFormulario.replaceChildren() }), enviar),
    );

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      limpiarErrores(form);
      zonaError.replaceChildren();

      const datos: ZonaInput = { nombre: valorCampo(form, 'nombre'), descripcion: valorCampo(form, 'descripcion') };
      if (!datos.nombre.trim()) {
        mostrarErrores(form, { nombre: 'Indica un nombre' });
        return;
      }

      void conCarga(enviar, async () => {
        try {
          await zonasService.crear(datos);
          toast('Zona creada');
          zonaFormulario.replaceChildren();
          zonas = await zonasService.listar();
          pintar();
        } catch (error) {
          zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
        }
      });
    });

    zonaFormulario.replaceChildren(
      tarjeta([h('h2', { class: 'mb-4 text-2xl font-extrabold tracking-tight text-tinta' }, 'Nueva zona'), form], 'animate-entrar p-6 sm:p-8'),
    );
  };

  pintar();

  return pagina(
    {
      antetitulo: 'Gestor',
      titulo: 'Zonas',
      subtitulo: 'Lugares de tu entidad donde pueden perderse o encontrarse objetos.',
      acciones: boton('Nueva zona', { alPulsar: mostrarFormulario, testid: 'nueva-zona', icono: 'mas', variante: 'acento' }),
    },
    zonaFormulario,
    lista,
  );
}
