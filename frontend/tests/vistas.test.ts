import { beforeEach, describe, expect, it, vi } from 'vitest';
import { filtrarHallazgos, nivelAfinidad, vistaCatalogoHallazgos, vistaDetallePerdida } from '../src/cliente/coincidencias';
import { mensajeEstadoReclamacion, vistaMisReclamaciones } from '../src/cliente/reclamaciones';
import { vistaLogin } from '../src/auth/login';
import { cumpleFiltro, vistaDetalleReclamacion } from '../src/gestor/devoluciones';
import { api, ApiError } from '../src/core/apiClient';
import type { ContextoRuta } from '../src/core/router';
import { guardarEntidadActiva, obtenerSesion } from '../src/core/state';
import { zonasService } from '../src/services/zonas.service';
import type { HallazgoAdmin, HallazgoPublico, Perdida, Reclamacion, ReclamacionDetalle } from '../src/types/entities';
import { esperar, respuestaAuth } from './helpers';

function contexto(params: Record<string, string> = {}, query = '') {
  const navegar = vi.fn<ContextoRuta['navegar']>();
  const ctx: ContextoRuta = { params, query: new URLSearchParams(query), navegar };
  return Object.assign(ctx, { navegar });
}

function escribir(raiz: ParentNode, selector: string, valor: string): void {
  const control = raiz.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(selector);
  if (!control) throw new Error(`No existe ${selector}`);
  control.value = valor;
}

function enviar(form: HTMLFormElement | null): void {
  form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

const zona = { id: 'z1', entidad_id: 'e1', nombre: 'Biblioteca', descripcion: null, activa: true, creado_en: '2026-12-01T10:00:00.000Z' };
const zonas = [zona];

const perdida: Perdida = {
  id: 'p1',
  entidad_id: 'e1',
  zona_id: 'z1',
  usuario_id: 'u1',
  categoria: 'Electrónica',
  descripcion: 'Portátil negro con funda gris',
  fecha_estimada: '2026-12-01',
  estado: 'ABIERTA',
  creado_en: '2026-12-01T10:00:00.000Z',
};

const hallazgo: HallazgoPublico = {
  id: 'h1',
  entidad_id: 'e1',
  zona_id: 'z1',
  gestor_id: 'g1',
  categoria: 'Electrónica',
  descripcion_publica: 'Portátil negro encontrado en la biblioteca',
  fecha_encuentro: '2026-12-02',
  estado: 'EN_CUSTODIA',
  creado_en: '2026-12-02T10:00:00.000Z',
};

const reclamacion: Reclamacion = {
  id: 'r1',
  entidad_id: 'e1',
  perdida_id: 'p1',
  hallazgo_id: 'h1',
  usuario_id: 'u1',
  respuesta_verificacion: 'Tiene una pegatina roja en la tapa',
  estado: 'PENDIENTE',
  fecha_aprobacion: null,
  fecha_entrega: null,
  creado_en: '2026-12-02T11:00:00.000Z',
};

beforeEach(() => {
  localStorage.clear();
  document.body.replaceChildren();
});

describe('vistaLogin', () => {
  it('no llama a la API si el formulario es inválido', () => {
    const login = vi.spyOn(api.auth, 'login');
    const vista = vistaLogin(contexto());
    enviar(vista.querySelector('form'));

    expect(login).not.toHaveBeenCalled();
    expect(vista.querySelector('[data-error-de="email"]')?.textContent).toBe('Introduce tu email');
  });

  it('inicia sesión y redirige al destino "next"', async () => {
    const respuesta = respuestaAuth('CLIENTE');
    const login = vi.spyOn(api.auth, 'login').mockResolvedValue(respuesta);
    const ctx = contexto({}, 'next=/hallazgos');
    const vista = vistaLogin(ctx);

    escribir(vista, '[name="email"]', 'cliente@demo.com');
    escribir(vista, '[name="password"]', 'Password123!');
    enviar(vista.querySelector('form'));
    await esperar();

    expect(login).toHaveBeenCalledWith({ email: 'cliente@demo.com', password: 'Password123!' });
    expect(obtenerSesion()?.usuario.rol).toBe('CLIENTE');
    expect(ctx.navegar).toHaveBeenCalledWith('/hallazgos', { reemplazar: true });
  });

  it('muestra el error del servidor si las credenciales no son válidas', async () => {
    vi.spyOn(api.auth, 'login').mockRejectedValue(new ApiError(401, 'Credenciales inválidas'));
    const ctx = contexto();
    const vista = vistaLogin(ctx);

    escribir(vista, '[name="email"]', 'cliente@demo.com');
    escribir(vista, '[name="password"]', 'mala');
    enviar(vista.querySelector('form'));
    await esperar();

    expect(vista.querySelector('[role="alert"]')?.textContent).toBe('Credenciales inválidas');
    expect(ctx.navegar).not.toHaveBeenCalled();
    expect(obtenerSesion()).toBeNull();
  });
});

describe('cliente', () => {
  it('filtra hallazgos por categoría y texto sin importar tildes', () => {
    const otro: HallazgoPublico = { ...hallazgo, id: 'h2', categoria: 'Papelería', descripcion_publica: 'Estuche azul' };
    expect(filtrarHallazgos([hallazgo, otro], '', 'portatil').map((x) => x.id)).toEqual(['h1']);
    expect(filtrarHallazgos([hallazgo, otro], 'Papelería', '').map((x) => x.id)).toEqual(['h2']);
    expect(filtrarHallazgos([hallazgo, otro], '', '')).toHaveLength(2);
  });

  it('clasifica la afinidad de una coincidencia', () => {
    expect(nivelAfinidad(8)).toEqual({ texto: 'Muy probable', porcentaje: 80 });
    expect(nivelAfinidad(2).texto).toBe('Posible');
    expect(nivelAfinidad(25).porcentaje).toBe(100);
  });

  it('el catálogo permite reclamar un objeto aportando una prueba', async () => {
    guardarEntidadActiva({ id: 'e1', nombre: 'Instituto' });
    vi.spyOn(zonasService, 'listar').mockResolvedValue(zonas);
    vi.spyOn(api.hallazgos, 'listarPublicos').mockResolvedValue([hallazgo]);
    vi.spyOn(api.perdidas, 'listar').mockResolvedValue([perdida]);
    vi.spyOn(api.reclamaciones, 'mias').mockResolvedValue([]);
    const crear = vi.spyOn(api.reclamaciones, 'crear').mockResolvedValue(reclamacion);
    const ctx = contexto();

    const vista = await vistaCatalogoHallazgos(ctx);
    expect(vista.querySelectorAll('[data-testid="tarjeta-hallazgo"]')).toHaveLength(1);
    expect(vista.textContent).not.toContain('nota_privada');

    vista.querySelector<HTMLButtonElement>('[data-testid="reclamar"]')?.click();
    escribir(vista, '[name="respuesta_verificacion"]', 'Tiene una pegatina roja en la tapa');
    enviar(vista.querySelector('[data-testid="form-reclamacion"]'));
    await esperar();

    expect(crear).toHaveBeenCalledWith({ perdida_id: 'p1', hallazgo_id: 'h1', respuesta_verificacion: 'Tiene una pegatina roja en la tapa' });
    expect(ctx.navegar).toHaveBeenCalledWith('/reclamaciones');
  });

  it('el detalle de una pérdida indica si ya se reclamó la coincidencia', async () => {
    guardarEntidadActiva({ id: 'e1', nombre: 'Instituto' });
    vi.spyOn(zonasService, 'listar').mockResolvedValue(zonas);
    vi.spyOn(api.perdidas, 'obtener').mockResolvedValue(perdida);
    vi.spyOn(api.reclamaciones, 'mias').mockResolvedValue([{ ...reclamacion, hallazgo, entidad_nombre: 'Instituto' }]);
    vi.spyOn(api.coincidencias, 'paraPerdida').mockResolvedValue([{ hallazgo, puntuacion: 9 }]);

    const vista = await vistaDetallePerdida(contexto({ id: 'p1' }));
    expect(vista.querySelector('[data-testid="reclamar"]')).toBeNull();
    expect(vista.textContent).toContain('Ya has enviado una reclamación');
    expect(vista.textContent).toContain('Muy probable');
  });

  it('mis reclamaciones muestran el objeto y marcan las de otros centros sin pedir nada más', async () => {
    guardarEntidadActiva({ id: 'e1', nombre: 'Instituto' });
    vi.spyOn(api.perdidas, 'listar').mockResolvedValue([perdida]);
    const obtenerPublico = vi.spyOn(api.hallazgos, 'obtenerPublico');
    vi.spyOn(api.reclamaciones, 'mias').mockResolvedValue([
      { ...reclamacion, id: 'r1', entidad_id: 'e1', hallazgo, entidad_nombre: 'Instituto' },
      { ...reclamacion, id: 'r2', entidad_id: 'e2', hallazgo: { ...hallazgo, id: 'h2', descripcion_publica: 'Gafas de sol en recepción' }, entidad_nombre: 'Gimnasio Demo' },
    ]);

    const vista = await vistaMisReclamaciones(contexto());
    expect(vista.querySelectorAll('[data-testid="tarjeta-reclamacion"]')).toHaveLength(2);
    expect(vista.textContent).toContain('Gafas de sol en recepción');
    const chips = vista.querySelectorAll('[data-testid="entidad-reclamacion"]');
    expect(chips).toHaveLength(1);
    expect(chips[0].textContent).toBe('Gimnasio Demo');
    expect(obtenerPublico).not.toHaveBeenCalled();
  });

  it('explica cada estado de la reclamación', () => {
    expect(mensajeEstadoReclamacion({ ...reclamacion, estado: 'APROBADA' })).toContain('recoger');
    expect(mensajeEstadoReclamacion({ ...reclamacion, estado: 'APROBADA', fecha_entrega: '2026-12-03T09:00:00.000Z' })).toContain('03/12/2026');
  });
});

describe('gestor', () => {
  const hallazgoAdmin: HallazgoAdmin = { ...hallazgo, nota_privada: 'Pegatina roja en la tapa' };
  const detalle = (cambios: Partial<Reclamacion> = {}, estadoHallazgo: HallazgoAdmin['estado'] = 'EN_CUSTODIA'): ReclamacionDetalle => ({
    reclamacion: { ...reclamacion, ...cambios },
    perdida,
    hallazgo: { ...hallazgoAdmin, estado: estadoHallazgo },
    reclamante: { id: 'u1', nombre: 'Ana' },
    puntuacionCompatibilidad: 9,
  });

  it('agrupa las reclamaciones por filtro', () => {
    expect(cumpleFiltro(reclamacion, 'PENDIENTE')).toBe(true);
    expect(cumpleFiltro({ ...reclamacion, estado: 'APROBADA' }, 'POR_ENTREGAR')).toBe(true);
    expect(cumpleFiltro({ ...reclamacion, estado: 'APROBADA', fecha_entrega: '2026-12-03' }, 'POR_ENTREGAR')).toBe(false);
    expect(cumpleFiltro({ ...reclamacion, estado: 'APROBADA', fecha_entrega: '2026-12-03' }, 'ENTREGADA')).toBe(true);
  });

  it('muestra la nota privada junto a la respuesta y permite aprobar', async () => {
    vi.spyOn(zonasService, 'listar').mockResolvedValue(zonas);
    vi.spyOn(api.reclamaciones, 'detalle').mockResolvedValue(detalle());
    const aprobar = vi.spyOn(api.reclamaciones, 'aprobar').mockResolvedValue({ ...reclamacion, estado: 'APROBADA' });
    const ctx = contexto({ id: 'r1' });

    const vista = await vistaDetalleReclamacion(ctx);
    expect(vista.querySelector('[data-testid="nota-privada"]')?.textContent).toBe('Pegatina roja en la tapa');
    // Con la nota privada 100% cubierta y 9 puntos de compatibilidad (90%), el total es 95%.
    expect(vista.querySelector('[data-testid="porcentaje-total"]')?.textContent).toBe('95%');
    expect(vista.querySelector('[data-testid="similitud"]')?.textContent).toContain('Coincidencia por nota privada');
    expect(vista.querySelector('[data-testid="similitud"]')?.textContent).toContain('Puntos de compatibilidad del objeto');
    expect(vista.querySelector('[data-testid="nombre-reclamante"]')?.textContent).toContain('Ana');

    const boton = vista.querySelector<HTMLButtonElement>('[data-testid="aprobar"]');
    boton?.click();
    expect(aprobar).not.toHaveBeenCalled();
    boton?.click();
    await esperar();

    expect(aprobar).toHaveBeenCalledWith('r1');
    expect(ctx.navegar).toHaveBeenCalledWith('/gestor/reclamaciones/r1', { reemplazar: true });
  });

  it('muestra el error 409 si otra persona aprobó antes', async () => {
    vi.spyOn(zonasService, 'listar').mockResolvedValue(zonas);
    vi.spyOn(api.reclamaciones, 'detalle').mockResolvedValue(detalle());
    vi.spyOn(api.reclamaciones, 'aprobar').mockRejectedValue(new ApiError(409, 'El hallazgo ya fue asignado a otra reclamación'));
    const vista = await vistaDetalleReclamacion(contexto({ id: 'r1' }));

    const boton = vista.querySelector<HTMLButtonElement>('[data-testid="aprobar"]');
    boton?.click();
    boton?.click();
    await esperar();
    expect(vista.querySelector('[role="alert"]')?.textContent).toBe('El hallazgo ya fue asignado a otra reclamación');
  });

  it('ofrece la acción adecuada según el estado', async () => {
    vi.spyOn(zonasService, 'listar').mockResolvedValue(zonas);
    const detalleSpy = vi.spyOn(api.reclamaciones, 'detalle');

    detalleSpy.mockResolvedValue(detalle({ estado: 'APROBADA' }, 'RESERVADO'));
    let vista = await vistaDetalleReclamacion(contexto({ id: 'r1' }));
    expect(vista.querySelector('[data-testid="entregar"]')).not.toBeNull();
    expect(vista.querySelector('[data-testid="aprobar"]')).toBeNull();

    detalleSpy.mockResolvedValue(detalle({ estado: 'PENDIENTE' }, 'RESERVADO'));
    vista = await vistaDetalleReclamacion(contexto({ id: 'r1' }));
    expect(vista.querySelector('[data-testid="aprobar"]')).toBeNull();
    expect(vista.querySelector('[data-testid="rechazar"]')).not.toBeNull();

    detalleSpy.mockResolvedValue(detalle({ estado: 'APROBADA', fecha_entrega: '2026-12-03T09:00:00.000Z' }, 'ENTREGADO'));
    vista = await vistaDetalleReclamacion(contexto({ id: 'r1' }));
    expect(vista.querySelector('[data-testid="acciones-reclamacion"] button')).toBeNull();
  });
});
