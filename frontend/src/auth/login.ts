import {
  alerta,
  boton,
  campo,
  conCarga,
  enlace,
  h,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  toast,
  valorCampo,
} from '../components/ui';
import { api } from '../core/apiClient';
import { destinoSeguro, rutaInicio } from '../core/router';
import type { ContextoRuta } from '../core/router';
import { guardarSesion } from '../core/state';
import type { AuthResponse } from '../types/entities';
import { hayErrores, validarLogin } from '../utils/validacion';
import { googleDisponible, montarBotonGoogle } from './google';

/** Contenedor centrado común a login y registro. */
export function marcoAuth(titulo: string, subtitulo: string, ...contenido: Node[]): HTMLElement {
  return h(
    'section',
    { class: 'mx-auto max-w-md py-8' },
    h(
      'div',
      { class: 'mb-8 text-center' },
      h('h1', { class: 'text-2xl font-bold tracking-tight text-slate-900' }, titulo),
      h('p', { class: 'mt-2 text-sm text-slate-500' }, subtitulo),
    ),
    h('div', { class: 'rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200' }, contenido),
  );
}

export function entrar(ctx: ContextoRuta, respuesta: AuthResponse): void {
  guardarSesion(respuesta);
  toast(`¡Hola, ${respuesta.usuario.nombre}!`);
  ctx.navegar(destinoSeguro(ctx.query.get('next')) ?? rutaInicio(respuesta.usuario.rol), { reemplazar: true });
}

export function vistaLogin(ctx: ContextoRuta): HTMLElement {
  const zonaError = h('div', { 'data-testid': 'error-login' });
  const enviar = boton('Entrar', { tipo: 'submit', testid: 'boton-entrar' });
  enviar.classList.add('w-full');

  const form = h(
    'form',
    { class: 'space-y-5', novalidate: true, 'data-testid': 'form-login' },
    campo({ etiqueta: 'Email', nombre: 'email', tipo: 'email', autocompletar: 'email', placeholder: 'tu@centro.edu' }),
    campo({ etiqueta: 'Contraseña', nombre: 'password', tipo: 'password', autocompletar: 'current-password' }),
    zonaError,
    enviar,
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();

    const datos = { email: valorCampo(form, 'email'), password: valorCampo(form, 'password') };
    const errores = validarLogin(datos);
    if (hayErrores(errores)) {
      mostrarErrores(form, errores);
      return;
    }

    void conCarga(enviar, async () => {
      try {
        entrar(ctx, await api.auth.login(datos));
      } catch (error) {
        zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    });
  });

  const google = h('div', { class: 'flex justify-center' });
  if (googleDisponible()) {
    montarBotonGoogle(google, (idToken) => {
      api.auth
        .google(idToken)
        .then((respuesta) => entrar(ctx, respuesta))
        .catch((error: unknown) => zonaError.replaceChildren(alerta('error', mensajeDeError(error))));
    });
  }

  return marcoAuth(
    'Inicia sesión',
    'Reporta objetos perdidos o gestiona los de tu centro.',
    form,
    ...(googleDisponible()
      ? [
          h(
            'div',
            { class: 'my-6 flex items-center gap-3 text-xs text-slate-400' },
            h('span', { class: 'h-px flex-1 bg-slate-200' }),
            'o',
            h('span', { class: 'h-px flex-1 bg-slate-200' }),
          ),
          google,
        ]
      : []),
    h('p', { class: 'mt-6 text-center text-sm text-slate-500' }, '¿No tienes cuenta? ', enlace('Regístrate', '/registro')),
    h(
      'details',
      { class: 'mt-6 rounded-lg bg-slate-50 p-3 text-xs text-slate-600' },
      h('summary', { class: 'cursor-pointer font-medium' }, 'Cuentas de demostración'),
      h(
        'ul',
        { class: 'mt-2 space-y-1' },
        h('li', {}, 'Superadmin: superadmin@demo.com'),
        h('li', {}, 'Gestor: gestor@instituto.demo'),
        h('li', {}, 'Cliente: cliente@demo.com'),
        h('li', {}, 'Contraseña: Password123!'),
      ),
    ),
  );
}
