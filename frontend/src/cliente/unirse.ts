// CLIENTE: alta en un centro con su código de invitación, escrito a mano o
// abriendo el enlace del QR del cartel (/unirse/:codigo).
import {
  alerta,
  boton,
  campo,
  conCarga,
  enlaceBoton,
  h,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  pagina,
  tarjeta,
  toast,
  valorCampo,
} from '../components/ui';
import type { ContextoRuta } from '../core/router';
import { guardarEntidadActiva } from '../core/state';
import { entidadesService } from '../services/entidades.service';
import type { EntidadPublica } from '../types/entities';

/** Guarda el centro como activo y avisa al usuario. */
export function entrarEnCentro(ctx: ContextoRuta, entidad: EntidadPublica, destino = '/hallazgos'): void {
  guardarEntidadActiva({ id: entidad.id, nombre: entidad.nombre });
  toast(`Ya formas parte de ${entidad.nombre}`);
  ctx.navegar(destino, { reemplazar: true });
}

/** Formulario "código del centro" reutilizable (selector y página de error). */
export function formularioCodigo(alUnirse: (entidad: EntidadPublica) => void, valorInicial = ''): HTMLFormElement {
  const zonaError = h('div');
  const enviar = boton('Unirme', { tipo: 'submit', icono: 'mas', testid: 'boton-unirse' });
  const bloque = campo({
    etiqueta: 'Código del centro',
    nombre: 'codigo',
    placeholder: 'Ej.: 7KQ2-M9XD',
    ayuda: 'Aparece en el cartel con QR de tu centro; también te lo puede dar la conserjería.',
    valor: valorInicial,
  });
  const entrada = bloque.querySelector('input');
  if (entrada) {
    entrada.autocomplete = 'off';
    entrada.spellcheck = false;
    entrada.setAttribute('autocapitalize', 'characters');
    entrada.setAttribute('data-testid', 'campo-codigo');
    entrada.classList.add('font-mono', 'uppercase', 'tracking-[0.2em]');
  }

  const form = h(
    'form',
    { class: 'space-y-3', novalidate: true, 'data-testid': 'form-unirse' },
    h('div', { class: 'flex flex-col gap-3 sm:flex-row sm:items-start' }, h('div', { class: 'flex-1' }, bloque), h('div', { class: 'sm:pt-[30px]' }, enviar)),
    zonaError,
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();
    const codigo = valorCampo(form, 'codigo');
    if (!codigo) {
      mostrarErrores(form, { codigo: 'Escribe el código del centro' });
      return;
    }
    void conCarga(enviar, async () => {
      try {
        alUnirse(await entidadesService.unirse(codigo));
      } catch (error) {
        mostrarErrores(form, { codigo: mensajeDeError(error) });
      }
    });
  });
  return form;
}

/** /unirse/:codigo — se abre al escanear el QR del cartel. */
export async function vistaUnirse(ctx: ContextoRuta): Promise<HTMLElement> {
  const codigo = ctx.params.codigo ?? '';
  try {
    const entidad = await entidadesService.unirse(codigo);
    entrarEnCentro(ctx, entidad);
    return h('div');
  } catch (error) {
    return pagina(
      {
        antetitulo: 'Unirse a un centro',
        titulo: 'No hemos podido unirte',
        subtitulo: 'Comprueba el código del cartel o escríbelo a mano.',
      },
      alerta('error', mensajeDeError(error)),
      tarjeta([formularioCodigo((entidad) => entrarEnCentro(ctx, entidad), codigo)]),
      h('div', {}, enlaceBoton('Ver mis centros', '/entidades', { icono: 'atras', variante: 'fantasma' })),
    );
  }
}
