import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLAVE_ENTIDAD,
  CLAVE_SESION,
  cerrarSesion,
  decodificarPayload,
  guardarEntidadActiva,
  guardarSesion,
  hayEntidadActiva,
  obtenerEntidadActiva,
  obtenerSesion,
  rolActual,
  suscribirse,
  tokenExpirado,
} from '../src/core/state';
import { crearToken, respuestaAuth } from './helpers';

beforeEach(() => {
  localStorage.clear();
});

describe('decodificarPayload', () => {
  it('lee el payload de un JWT, incluidos caracteres no ASCII', () => {
    const token = crearToken({ sub: 'x' });
    const payloadUtf8 = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ nombre: 'Begoña' }))));
    const tokenUtf8 = `a.${payloadUtf8.replace(/=+$/, '')}.b`;
    expect(decodificarPayload(token)).toMatchObject({ sub: 'x' });
    expect(decodificarPayload(tokenUtf8)).toEqual({ nombre: 'Begoña' });
  });

  it('devuelve null si el token está mal formado', () => {
    expect(decodificarPayload('no-es-un-jwt')).toBeNull();
    expect(decodificarPayload('a.%%%.c')).toBeNull();
  });
});

describe('tokenExpirado', () => {
  it('compara exp con la hora actual', () => {
    const token = crearToken({ exp: 1000 });
    expect(tokenExpirado(token, 999_000)).toBe(false);
    expect(tokenExpirado(token, 1_000_000)).toBe(true);
  });

  it('trata los tokens ilegibles como expirados y los que no tienen exp como válidos', () => {
    expect(tokenExpirado('basura')).toBe(true);
    expect(tokenExpirado(crearToken({ sub: 'x' }))).toBe(false);
  });
});

describe('sesión en localStorage', () => {
  it('guarda, recupera y cierra la sesión', () => {
    const respuesta = respuestaAuth('GESTOR');
    guardarSesion(respuesta);

    expect(obtenerSesion()).toEqual({ token: respuesta.token, usuario: respuesta.usuario });
    expect(rolActual()).toBe('GESTOR');

    cerrarSesion();
    expect(obtenerSesion()).toBeNull();
    expect(rolActual()).toBeNull();
  });

  it('descarta una sesión con el token caducado', () => {
    guardarSesion(respuestaAuth('CLIENTE', -60));
    expect(obtenerSesion()).toBeNull();
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
  });

  it('descarta datos corruptos o con un rol desconocido', () => {
    localStorage.setItem(CLAVE_SESION, '{no json');
    expect(obtenerSesion()).toBeNull();

    const manipulada = respuestaAuth();
    localStorage.setItem(
      CLAVE_SESION,
      JSON.stringify({ token: manipulada.token, usuario: { ...manipulada.usuario, rol: 'ADMIN' } }),
    );
    expect(obtenerSesion()).toBeNull();
  });

  it('avisa a los suscriptores al iniciar y cerrar sesión', () => {
    const oyente = vi.fn();
    const desuscribir = suscribirse(oyente);

    guardarSesion(respuestaAuth());
    cerrarSesion();
    expect(oyente).toHaveBeenNthCalledWith(1, expect.objectContaining({ token: expect.any(String) }));
    expect(oyente).toHaveBeenNthCalledWith(2, null);

    desuscribir();
    guardarSesion(respuestaAuth());
    expect(oyente).toHaveBeenCalledTimes(2);
  });
});

describe('entidad activa', () => {
  it('guarda, recupera y limpia la entidad activa', () => {
    expect(obtenerEntidadActiva()).toBeNull();
    expect(hayEntidadActiva()).toBe(false);

    guardarEntidadActiva({ id: 'e1', nombre: 'Instituto' });
    expect(obtenerEntidadActiva()).toEqual({ id: 'e1', nombre: 'Instituto' });
    expect(hayEntidadActiva()).toBe(true);

    cerrarSesion();
    expect(localStorage.getItem(CLAVE_ENTIDAD)).toBeNull();
  });
});
