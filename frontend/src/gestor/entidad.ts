// GESTOR: datos de su propia entidad e invitación (código + QR) para que sus
// usuarios se unan sin que nadie tenga que darlos de alta a mano.
import { codigoQr, enlaceUnirse } from '../components/qr';
import {
  alerta,
  boton,
  campo,
  conCarga,
  enlaceBoton,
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
import type { Entidad, Invitacion } from '../types/entities';

/** Copia un texto al portapapeles (con alternativa para navegadores antiguos). */
export async function copiarAlPortapapeles(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}

/** Aviso fijo para el gestor de una entidad suspendida. */
export function avisoSuspension(entidad: Pick<Entidad, 'activa'>): HTMLElement | null {
  return entidad.activa
    ? null
    : alerta(
        'aviso',
        'Tu entidad está suspendida por la administración de la plataforma: mientras tanto no puedes registrar objetos ni gestionar reclamaciones.',
      );
}

function tarjetaInvitacion(entidad: Entidad, invitacion: Invitacion): HTMLElement {
  const enlace = enlaceUnirse(invitacion.codigo);
  return tarjeta(
    [
      h(
        'div',
        { class: 'flex flex-col gap-6 sm:flex-row sm:items-center' },
        h(
          'div',
          { class: 'mx-auto shrink-0 rounded-[18px] bg-white p-2.5 shadow-[0_10px_30px_-12px_rgb(60_40_120/0.35)] sm:mx-0' },
          codigoQr(enlace, `Código QR para unirse a ${entidad.nombre}`, 'h-36 w-36'),
        ),
        h(
          'div',
          { class: 'min-w-0 flex-1' },
          h('h2', { class: 'text-2xl font-extrabold tracking-tight text-tinta' }, 'Invita a tus usuarios'),
          h(
            'p',
            { class: 'mt-1.5 text-sm font-medium leading-relaxed text-suave' },
            'Quien escanee el QR o escriba el código se une a tu entidad y puede consultar los objetos encontrados y avisar de sus pérdidas.',
          ),
          h('p', { class: 'mt-4 text-xs font-bold text-suave' }, 'Código de la entidad'),
          h(
            'p',
            { class: 'font-mono text-3xl font-extrabold tracking-[0.18em] text-tinta', 'data-testid': 'codigo-invitacion' },
            invitacion.codigo,
          ),
          h(
            'div',
            { class: 'mt-4 flex flex-wrap gap-2' },
            enlaceBoton('Imprimir cartel', '/gestor/cartel', { variante: 'primario', icono: 'documento', testid: 'ver-cartel' }),
            boton('Copiar enlace', {
              variante: 'secundario',
              icono: 'portapapeles',
              testid: 'copiar-enlace',
              alPulsar: () => {
                void copiarAlPortapapeles(enlace).then((copiado) =>
                  toast(copiado ? 'Enlace copiado' : `No se pudo copiar. Enlace: ${enlace}`, copiado ? 'exito' : 'aviso'),
                );
              },
            }),
          ),
          h(
            'p',
            { class: 'mt-3 text-xs font-medium text-suave' },
            'Si cambias el slug de la entidad, el código cambia y los carteles antiguos dejan de servir.',
          ),
        ),
      ),
    ],
    '',
    { 'data-testid': 'tarjeta-invitacion' },
  );
}

export async function vistaEntidadGestor(ctx: ContextoRuta): Promise<HTMLElement> {
  const [entidad, invitacion] = await Promise.all([entidadesService.miEntidad(), entidadesService.miInvitacion()]);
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
    { antetitulo: 'Gestor', titulo: 'Mi entidad', subtitulo: 'Configura los datos de tu entidad e invita a tus usuarios.' },
    avisoSuspension(entidad),
    tarjetaInvitacion(entidad, invitacion),
    tarjeta([h('h2', { class: 'mb-4 text-2xl font-extrabold tracking-tight text-tinta' }, 'Datos de la entidad'), form]),
  );
}
