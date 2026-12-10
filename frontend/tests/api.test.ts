import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, configurarApi, peticion } from '../src/core/apiClient';
import { vistaError } from '../src/components/paginas';
import { guardarEntidadActiva, guardarSesion, obtenerEntidadActiva } from '../src/core/state';
import { respuestaAuth, respuestaJson } from './helpers';

const fetchMock = vi.fn<typeof fetch>();

function ultimaLlamada(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls.at(-1) ?? [];
  return { url: String(url), init: init ?? {} };
}

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  configurarApi({ baseUrl: 'http://api.test/', alNoAutorizado: null });
});

afterEach(() => {
  configurarApi({ alNoAutorizado: null });
});

describe('peticion', () => {
  it('hace GET a la URL base sin barra duplicada y devuelve el JSON', async () => {
    fetchMock.mockResolvedValue(respuestaJson([{ id: 'p1' }]));

    await expect(api.perdidas.listar()).resolves.toEqual([{ id: 'p1' }]);
    const { url, init } = ultimaLlamada();
    expect(url).toBe('http://api.test/api/perdidas');
    expect(init.method).toBe('GET');
    expect(init.body).toBeUndefined();
  });

  it('envía el cuerpo como JSON y la cabecera Authorization si hay sesión', async () => {
    const sesion = respuestaAuth();
    guardarSesion(sesion);
    fetchMock.mockResolvedValue(respuestaJson({ id: 'p1' }, 201));

    await api.perdidas.crear({ categoria: 'Ropa', descripcion: 'Sudadera', zona_id: 'z1' });

    const { init } = ultimaLlamada();
    const cabeceras = init.headers as Record<string, string>;
    expect(init.method).toBe('POST');
    expect(cabeceras.Authorization).toBe(`Bearer ${sesion.token}`);
    expect(cabeceras['Content-Type']).toBe('application/json');
    expect(JSON.parse(String(init.body))).toEqual({ categoria: 'Ropa', descripcion: 'Sudadera', zona_id: 'z1' });
  });

  it('envía la cabecera X-Entidad-Id cuando el cliente tiene una entidad activa', async () => {
    guardarEntidadActiva({ id: 'e1', nombre: 'Instituto' });
    fetchMock.mockResolvedValue(respuestaJson([]));

    await api.perdidas.listar();

    const cabeceras = ultimaLlamada().init.headers as Record<string, string>;
    expect(cabeceras['X-Entidad-Id']).toBe('e1');
  });

  it('codifica los identificadores en la URL', async () => {
    fetchMock.mockResolvedValue(respuestaJson({}));
    await api.reclamaciones.aprobar('a/b');
    expect(ultimaLlamada().url).toBe('http://api.test/api/reclamaciones/a%2Fb/aprobar');
  });

  it('convierte un 400 con detalle de Zod en ApiError con errores por campo', async () => {
    fetchMock.mockResolvedValue(
      respuestaJson({ error: 'Datos de entrada inválidos', detalle: [{ campo: 'email', mensaje: 'Invalid email' }, { x: 1 }] }, 400),
    );

    const error = await peticion('/api/auth/registro', 'POST', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: 'Datos de entrada inválidos', detalle: [{ campo: 'email', mensaje: 'Invalid email' }] });
  });

  it('usa un mensaje por defecto si el cuerpo del error no es JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 409 }));
    await expect(peticion('/x')).rejects.toMatchObject({ status: 409, message: 'La operación entra en conflicto con el estado actual' });
  });

  it('lanza ApiError con status 0 si no hay conexión', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(peticion('/x')).rejects.toMatchObject({ status: 0 });
  });

  it('llama a alNoAutorizado ante un 401 solo si había sesión', async () => {
    const alNoAutorizado = vi.fn();
    configurarApi({ alNoAutorizado });

    fetchMock.mockResolvedValue(respuestaJson({ error: 'Credenciales inválidas' }, 401));
    await expect(api.auth.login({ email: 'a@b.c', password: 'x' })).rejects.toMatchObject({ status: 401 });
    expect(alNoAutorizado).not.toHaveBeenCalled();

    guardarSesion(respuestaAuth());
    fetchMock.mockResolvedValue(respuestaJson({ error: 'Token inválido o expirado' }, 401));
    await expect(api.perdidas.listar()).rejects.toMatchObject({ status: 401 });
    expect(alNoAutorizado).toHaveBeenCalledTimes(1);
  });

  it('si el centro activo del cliente está suspendido, lo olvida y expone el código', async () => {
    guardarSesion(respuestaAuth('CLIENTE'));
    guardarEntidadActiva({ id: 'e1', nombre: 'Gimnasio' });
    fetchMock.mockResolvedValue(
      respuestaJson({ error: 'Este centro está suspendido temporalmente.', codigo: 'ENTIDAD_SUSPENDIDA' }, 403),
    );

    await expect(api.hallazgos.listarPublicos()).rejects.toMatchObject({ status: 403, codigo: 'ENTIDAD_SUSPENDIDA' });
    expect(obtenerEntidadActiva()).toBeNull();
  });

  it('un 403 normal no borra la entidad activa', async () => {
    guardarSesion(respuestaAuth('CLIENTE'));
    guardarEntidadActiva({ id: 'e1', nombre: 'Gimnasio' });
    fetchMock.mockResolvedValue(respuestaJson({ error: 'No tienes acceso a esta entidad' }, 403));

    await expect(api.hallazgos.listarPublicos()).rejects.toMatchObject({ status: 403, codigo: null });
    expect(obtenerEntidadActiva()).not.toBeNull();
  });
});

describe('vistaError', () => {
  it('muestra una página propia cuando la entidad está suspendida', () => {
    const vista = vistaError(new ApiError(403, 'Tu entidad está suspendida', [], 'ENTIDAD_SUSPENDIDA'));
    expect(vista.getAttribute('data-testid')).toBe('pagina-suspendida');
    expect(vista.textContent).toContain('Tu entidad está suspendida');
    expect(vistaError(new ApiError(403, 'No')).getAttribute('data-testid')).toBe('pagina-403');
  });
});
