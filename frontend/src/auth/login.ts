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
import { icono } from '../components/iconos';
import type { NombreIcono } from '../components/iconos';
import { logo } from '../components/layout';
import { api } from '../core/apiClient';
import { destinoSeguro, rutaInicio } from '../core/router';
import type { ContextoRuta } from '../core/router';
import { guardarSesion } from '../core/state';
import type { AuthResponse } from '../types/entities';
import { hayErrores, validarLogin } from '../utils/validacion';
import { googleDisponible, montarBotonGoogle } from './google';

const PASOS: Array<{ icono: NombreIcono; titulo: string; texto: string }> = [
  { icono: 'etiqueta', titulo: 'Reporta lo que has perdido', texto: 'Categoría, descripción y dónde pudo ser.' },
  { icono: 'buscar', titulo: 'Consulta las coincidencias', texto: 'Lo comparamos con lo que entrega el gestor.' },
  { icono: 'mano', titulo: 'Demuestra que es tuyo', texto: 'Un detalle que solo el dueño conoce.' },
];

/** Panel institucional azul marino: lema del servicio y los tres pasos numerados. */
function panelMarca(): HTMLElement {
  return h(
    'div',
    { class: 'flex h-full flex-col justify-between gap-12 bg-marca-800 px-6 py-10 text-white sm:px-12 lg:py-14' },
    logo(true),
    h(
      'div',
      {},
      h('p', { class: 'text-xs font-bold uppercase tracking-[0.18em] text-amber-300' }, 'Servicio de objetos perdidos'),
      h(
        'h2',
        { class: 'mt-4 max-w-lg text-4xl font-semibold leading-[1.08] xl:text-5xl' },
        'Lo que se pierde, ',
        h('em', { class: 'text-amber-200' }, 'vuelve a su dueño.'),
      ),
      h(
        'ol',
        { class: 'mt-10 max-w-lg divide-y divide-white/15 border-y border-white/15' },
        PASOS.map((paso, i) =>
          h(
            'li',
            { class: 'flex items-start gap-5 py-5' },
            h('span', { class: 'font-display text-4xl font-semibold leading-none text-amber-300', 'aria-hidden': 'true' }, String(i + 1)),
            h(
              'div',
              {},
              h('p', { class: 'flex items-center gap-2 font-semibold' }, icono(paso.icono, 'h-4 w-4 text-marca-200'), paso.titulo),
              h('p', { class: 'mt-1 text-sm text-marca-100' }, paso.texto),
            ),
          ),
        ),
      ),
    ),
    h(
      'p',
      { class: 'flex items-center gap-2 text-sm text-marca-100' },
      icono('candado', 'h-4 w-4 text-amber-300'),
      'Los detalles de verificación nunca se muestran a los clientes.',
    ),
  );
}

/** Pantalla común a login y registro: panel del servicio a la izquierda y formulario sobre papel a la derecha. */
export function marcoAuth(titulo: string, subtitulo: string, ...contenido: Node[]): HTMLElement {
  return h(
    'section',
    { class: 'grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' },
    h('div', { class: 'order-2 lg:order-1' }, panelMarca()),
    h(
      'div',
      { class: 'order-1 flex flex-col justify-center px-4 py-10 sm:px-10 lg:order-2' },
      h(
        'div',
        { class: 'mx-auto w-full max-w-md animate-entrar' },
        h('div', { class: 'mb-10 lg:hidden' }, logo()),
        h(
          'div',
          { class: 'rounded-lg border border-linea border-t-4 border-t-marca-700 bg-white px-6 py-8 sm:px-8' },
          h('h1', { class: 'text-4xl font-semibold text-marca-800' }, titulo),
          h('p', { class: 'mt-2 text-[15px] text-slate-600' }, subtitulo),
          h('div', { class: 'mt-8' }, contenido),
        ),
      ),
    ),
  );
}

export function entrar(ctx: ContextoRuta, respuesta: AuthResponse): void {
  guardarSesion(respuesta);
  toast(`¡Hola, ${respuesta.usuario.nombre}!`);
  ctx.navegar(destinoSeguro(ctx.query.get('next')) ?? rutaInicio(respuesta.usuario.rol), { reemplazar: true });
}

const DEMOS = [
  { texto: 'Cliente', email: 'cliente@demo.com', icono: 'usuario' as const },
  { texto: 'Gestor', email: 'gestor@instituto.demo', icono: 'caja' as const },
  { texto: 'Superadmin', email: 'superadmin@demo.com', icono: 'chispa' as const },
];

/** Atajos para la demo: rellenan el formulario con una cuenta del seed. */
function cuentasDemo(form: HTMLFormElement): HTMLElement {
  const rellenar = (email: string): void => {
    const campoEmail = form.elements.namedItem('email');
    const campoPassword = form.elements.namedItem('password');
    if (campoEmail instanceof HTMLInputElement) campoEmail.value = email;
    if (campoPassword instanceof HTMLInputElement) campoPassword.value = 'Password123!';
    form.querySelector<HTMLButtonElement>('[type="submit"]')?.focus();
  };
  return h(
    'div',
    { class: 'mt-8 border-t border-linea pt-6' },
    h('p', { class: 'text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800' }, 'Cuentas de demostración'),
    h(
      'div',
      { class: 'mt-3 grid grid-cols-3 gap-2' },
      DEMOS.map((demo) =>
        h(
          'button',
          {
            type: 'button',
            class: 'flex min-h-11 items-center gap-2 rounded-md bg-white px-3 py-2 text-left text-sm font-semibold text-tinta ring-1 ring-marca-200 transition hover:bg-marca-50 hover:ring-marca-400',
            title: demo.email,
            onclick: () => rellenar(demo.email),
          },
          icono(demo.icono, 'h-4 w-4 text-marca-600'),
          demo.texto,
        ),
      ),
    ),
    h('p', { class: 'mt-3 text-xs text-slate-600' }, 'cliente@demo.com · gestor@instituto.demo · superadmin@demo.com · Password123!'),
  );
}

export function vistaLogin(ctx: ContextoRuta): HTMLElement {
  const zonaError = h('div', { 'data-testid': 'error-login' });
  const enviar = boton('Entrar', { tipo: 'submit', testid: 'boton-entrar', iconoFinal: 'flecha' });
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
    'Accede para reportar pérdidas o gestionar los objetos encontrados.',
    form,
    ...(googleDisponible()
      ? [
          h(
            'div',
            { class: 'my-6 flex items-center gap-3 text-xs text-slate-500' },
            h('span', { class: 'h-px flex-1 bg-linea' }),
            'o',
            h('span', { class: 'h-px flex-1 bg-linea' }),
          ),
          google,
        ]
      : []),
    h('p', { class: 'mt-6 text-center text-sm text-slate-600' }, '¿No tienes cuenta? ', enlace('Regístrate', '/registro')),
    cuentasDemo(form),
  );
}
