// GESTOR: edición de los datos de su propia entidad.
import {
  alerta,
  boton,
  campo,
  conCarga,
  h,
  limpiarErrores,
  mensajeDeError,
  pagina,
  tarjeta,
  toast,
  valorCampo,
} from '../components/ui';
import type { ContextoRuta } from '../core/router';
import { entidadesService } from '../services/entidades.service';

export async function vistaEntidadGestor(ctx: ContextoRuta): Promise<HTMLElement> {
  const entidad = await entidadesService.miEntidad();
  const zonaError = h('div');
  const enviar = boton('Guardar cambios', { tipo: 'submit', testid: 'guardar-entidad', icono: 'check' });

  const form = h(
    'form',
    { class: 'space-y-4', novalidate: true, 'data-testid': 'form-entidad' },
    campo({ etiqueta: 'Nombre', nombre: 'nombre', valor: entidad.nombre }),
    campo({ etiqueta: 'Tipo', nombre: 'tipo', valor: entidad.tipo }),
    campo({ etiqueta: 'Slug', nombre: 'slug', valor: entidad.slug }),
    zonaError,
    h('div', { class: 'flex justify-end' }, enviar),
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();

    const datos = {
      nombre: valorCampo(form, 'nombre'),
      tipo: valorCampo(form, 'tipo'),
      slug: valorCampo(form, 'slug'),
    };
    if (!datos.nombre.trim() || !datos.tipo.trim() || !datos.slug.trim()) {
      zonaError.replaceChildren(alerta('error', 'Todos los campos son obligatorios'));
      return;
    }

    void conCarga(enviar, async () => {
      try {
        await entidadesService.actualizar(entidad.id, datos);
        toast('Entidad actualizada');
        ctx.navegar('/gestor/entidad', { reemplazar: true });
      } catch (error) {
        zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    });
  });

  return pagina(
    { antetitulo: 'Gestor', titulo: 'Mi entidad', subtitulo: 'Configura los datos de tu entidad.' },
    tarjeta([h('h2', { class: 'mb-4 text-2xl font-extrabold tracking-tight text-tinta' }, 'Datos de la entidad'), form]),
  );
}
