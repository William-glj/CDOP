import {
  alerta,
  boton,
  campo,
  conCarga,
  enlace,
  erroresDeApi,
  h,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  valorCampo,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { hayErrores, PASSWORD_MINIMA, validarRegistro } from '../utils/validacion';
import { avisoInvitacion, conDestino, entrar, marcoAuth } from './login';

export function vistaRegistro(ctx: ContextoRuta): HTMLElement {
  const zonaError = h('div', { 'data-testid': 'error-registro' });
  const enviar = boton('Crear cuenta', { tipo: 'submit', testid: 'boton-registro', iconoFinal: 'flecha' });
  enviar.classList.add('w-full');

  const form = h(
    'form',
    { class: 'space-y-5', novalidate: true, 'data-testid': 'form-registro' },
    campo({ etiqueta: 'Nombre completo', nombre: 'nombre', autocompletar: 'name' }),
    campo({ etiqueta: 'Email', nombre: 'email', tipo: 'email', autocompletar: 'email' }),
    campo({
      etiqueta: 'Contraseña',
      nombre: 'password',
      tipo: 'password',
      autocompletar: 'new-password',
      ayuda: `Mínimo ${PASSWORD_MINIMA} caracteres.`,
    }),
    campo({ etiqueta: 'Repite la contraseña', nombre: 'confirmacion', tipo: 'password', autocompletar: 'new-password' }),
    zonaError,
    enviar,
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();

    const datos = {
      nombre: valorCampo(form, 'nombre'),
      email: valorCampo(form, 'email'),
      password: valorCampo(form, 'password'),
      confirmacion: valorCampo(form, 'confirmacion'),
    };
    const errores = validarRegistro(datos);
    if (hayErrores(errores)) {
      mostrarErrores(form, errores);
      return;
    }

    void conCarga(enviar, async () => {
      try {
        // El rol no se envía: el backend asigna siempre CLIENTE.
        entrar(ctx, await api.auth.registro({ nombre: datos.nombre, email: datos.email, password: datos.password }));
      } catch (error) {
        mostrarErrores(form, erroresDeApi(error));
        zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    });
  });

  return marcoAuth(
    'Crea tu cuenta',
    'Las cuentas nuevas son de cliente. Las de gestor y superadmin las da de alta la plataforma.',
    avisoInvitacion(ctx),
    form,
    h('p', { class: 'mt-6 text-center text-sm text-suave' }, '¿Ya tienes cuenta? ', enlace('Inicia sesión', conDestino('/login', ctx))),
  );
}
