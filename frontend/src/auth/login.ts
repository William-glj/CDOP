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

const COLORES_PASO = ['from-[#ffb86b] to-[#ff7eb3]', 'from-[#6cc6ff] to-[#7a6cff]', 'from-[#5ee0a0] to-[#2bb5a6]'];

/** Presentación del servicio sobre el fondo aurora: lema y los tres pasos en tarjetas de cristal. */
function panelMarca(): HTMLElement {
  return h(
    'div',
    { class: 'flex h-full flex-col justify-center gap-10 px-6 py-10 sm:px-12 lg:py-14' },
    h('div', { class: 'hidden lg:block' }, logo()),
    h(
      'div',
      {},
      h('p', { class: 'inline-flex items-center gap-1.5 font-semibold text-marca-500' }, 'Servicio de objetos perdidos ', h('span', { 'aria-hidden': 'true' }, '✦')),
      h(
        'h2',
        { class: 'mt-3 max-w-lg text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] xl:text-5xl' },
        'Lo que se pierde, ',
        h('span', { class: 'bg-linear-135 from-[#ff5fa2] to-marca-600 bg-clip-text text-transparent' }, 'vuelve a su dueño.'),
      ),
      h(
        'ol',
        { class: 'mt-8 grid max-w-lg gap-3' },
        PASOS.map((paso, i) =>
          h(
            'li',
            { class: 'cristal flex items-center gap-4 rounded-[20px] px-4 py-3.5' },
            h(
              'span',
              { class: `grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-linear-135 text-white ${COLORES_PASO[i]}`, 'aria-hidden': 'true' },
              icono(paso.icono, 'h-5 w-5'),
            ),
            h(
              'div',
              {},
              h('p', { class: 'font-bold' }, h('span', { class: 'text-marca-500' }, `${i + 1}. `), paso.titulo),
              h('p', { class: 'mt-0.5 text-sm font-medium text-suave' }, paso.texto),
            ),
          ),
        ),
      ),
    ),
    h(
      'p',
      { class: 'flex items-center gap-2 text-sm font-semibold text-suave' },
      icono('candado', 'h-4 w-4 text-marca-500'),
      'Los detalles de verificación nunca se muestran a los clientes.',
    ),
  );
}

/** Pantalla común a login y registro: presentación a la izquierda y formulario de cristal a la derecha. */
export function marcoAuth(titulo: string, subtitulo: string, ...contenido: Array<Node | null>): HTMLElement {
  return h(
    'section',
    { class: 'mx-auto grid min-h-screen max-w-6xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center' },
    h('div', { class: 'order-2 lg:order-1' }, panelMarca()),
    h(
      'div',
      { class: 'order-1 flex flex-col justify-center px-4 py-10 sm:px-10 lg:order-2' },
      h(
        'div',
        { class: 'mx-auto w-full max-w-md animate-entrar' },
        h('div', { class: 'mb-8 lg:hidden' }, logo()),
        h(
          'div',
          { class: 'cristal rounded-[28px] px-6 py-8 sm:px-8' },
          h('h1', { class: 'text-[34px] font-extrabold leading-tight tracking-[-0.035em]' }, titulo),
          h('p', { class: 'mt-2 text-[15px] font-medium text-suave' }, subtitulo),
          h('div', { class: 'mt-8' }, contenido),
        ),
      ),
    ),
  );
}

/** Mantiene el destino pendiente (?next=) al pasar de login a registro y viceversa. */
export function conDestino(ruta: string, ctx: ContextoRuta): string {
  const destino = destinoSeguro(ctx.query.get('next'));
  return destino ? `${ruta}?next=${encodeURIComponent(destino)}` : ruta;
}

/** Aviso cuando se llega desde el QR de un cartel sin haber iniciado sesión. */
export function avisoInvitacion(ctx: ContextoRuta): HTMLElement | null {
  const destino = destinoSeguro(ctx.query.get('next'));
  if (!destino?.startsWith('/unirse/')) return null;
  return h(
    'div',
    { class: 'mb-5', 'data-testid': 'aviso-invitacion' },
    alerta('info', 'Inicia sesión o crea tu cuenta y te uniremos al centro automáticamente.'),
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
    { class: 'mt-8 border-t border-tinta/10 pt-6' },
    h('p', { class: 'text-center text-sm font-bold text-tinta' }, 'Cuentas de demostración'),
    h(
      'div',
      { class: 'mt-3 grid grid-cols-3 gap-2' },
      DEMOS.map((demo) =>
        h(
          'button',
          {
            type: 'button',
            class: 'flex min-h-11 items-center gap-2 rounded-[14px] bg-white/75 px-4 py-2 text-left text-sm font-bold text-tinta ring-1 ring-inset ring-tinta/10 transition hover:bg-white hover:ring-marca-300',
            title: demo.email,
            onclick: () => rellenar(demo.email),
          },
          icono(demo.icono, 'h-4 w-4 text-marca-500'),
          demo.texto,
        ),
      ),
    ),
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
    avisoInvitacion(ctx),
    form,
    ...(googleDisponible()
      ? [
          h(
            'div',
            { class: 'my-6 flex items-center gap-3 text-xs font-semibold text-suave' },
            h('span', { class: 'h-px flex-1 bg-tinta/10' }),
            'o',
            h('span', { class: 'h-px flex-1 bg-tinta/10' }),
          ),
          google,
        ]
      : []),
    h('p', { class: 'mt-6 text-center text-sm font-medium text-suave' }, '¿No tienes cuenta? ', enlace('Regístrate', conDestino('/registro', ctx))),
    cuentasDemo(form),
  );
}
