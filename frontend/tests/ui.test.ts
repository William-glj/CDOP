import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enlacesPara, esActivo } from '../src/components/navbar';
import {
  botonConfirmable,
  campo,
  conCarga,
  erroresDeApi,
  h,
  insigniaEstado,
  limpiarErrores,
  mostrarErrores,
  toast,
  valorCampo,
} from '../src/components/ui';
import { ApiError } from '../src/core/api';

beforeEach(() => {
  document.body.replaceChildren();
});

describe('h()', () => {
  it('crea elementos con atributos, clases, eventos e hijos', () => {
    const alPulsar = vi.fn();
    const el = h('button', { class: 'btn', type: 'button', disabled: false, 'data-x': 1, onclick: alPulsar }, 'Hola', null, [' ', 'mundo']);
    el.click();

    expect(el.className).toBe('btn');
    expect(el.getAttribute('data-x')).toBe('1');
    expect(el.hasAttribute('disabled')).toBe(false);
    expect(el.textContent).toBe('Hola mundo');
    expect(alPulsar).toHaveBeenCalledTimes(1);
  });

  it('inserta el texto como texto, nunca como HTML (XSS)', () => {
    const el = h('div', {}, '<img src=x onerror="alert(1)">');
    expect(el.querySelector('img')).toBeNull();
    expect(el.textContent).toBe('<img src=x onerror="alert(1)">');
  });
});

describe('formularios', () => {
  function formulario(): HTMLFormElement {
    return h(
      'form',
      {},
      campo({ etiqueta: 'Email', nombre: 'email', tipo: 'email', valor: '  a@b.es  ' }),
      campo({ etiqueta: 'Categoría', nombre: 'categoria', tipo: 'select', opciones: ['Ropa', 'Llaves'], valor: 'Llaves' }),
    );
  }

  it('genera campos accesibles y lee sus valores', () => {
    const form = formulario();
    const label = form.querySelector('label[for="campo-email"]');
    expect(label?.textContent).toBe('Email');
    expect(valorCampo(form, 'email')).toBe('a@b.es');
    expect(valorCampo(form, 'categoria')).toBe('Llaves');
    expect(valorCampo(form, 'no-existe')).toBe('');
  });

  it('muestra y limpia errores por campo', () => {
    const form = formulario();
    document.body.append(form);
    mostrarErrores(form, { email: 'Email incorrecto' });

    const error = form.querySelector('[data-error-de="email"]');
    const input = form.querySelector('[name="email"]');
    expect(error?.textContent).toBe('Email incorrecto');
    expect(error?.classList.contains('hidden')).toBe(false);
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(input);

    limpiarErrores(form);
    expect(error?.classList.contains('hidden')).toBe(true);
    expect(input?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('traduce el detalle de un ApiError a errores por campo', () => {
    const error = new ApiError(400, 'Datos inválidos', [{ campo: 'email', mensaje: 'Invalid email' }]);
    expect(erroresDeApi(error)).toEqual({ email: 'Invalid email' });
    expect(erroresDeApi(new Error('x'))).toEqual({});
  });
});

describe('botones', () => {
  it('conCarga desactiva el botón mientras dura la acción', async () => {
    const btn = h('button', {}, 'Guardar');
    let estabaDesactivado = false;
    await conCarga(btn, async () => {
      estabaDesactivado = btn.disabled;
    });
    expect(estabaDesactivado).toBe(true);
    expect(btn.disabled).toBe(false);
    expect(btn.textContent).toBe('Guardar');
  });

  it('botonConfirmable exige dos clics', async () => {
    const accion = vi.fn(async () => undefined);
    const btn = botonConfirmable('Borrar', '¿Seguro?', 'peligro', accion);

    btn.click();
    expect(btn.textContent).toBe('¿Seguro?');
    expect(accion).not.toHaveBeenCalled();

    btn.click();
    await Promise.resolve();
    expect(accion).toHaveBeenCalledTimes(1);
  });
});

describe('otros componentes', () => {
  it('insigniaEstado muestra el texto del estado', () => {
    const insignia = insigniaEstado('APROBADA');
    expect(insignia.textContent).toBe('Aprobada');
    expect(insignia.dataset.estado).toBe('APROBADA');
  });

  it('toast añade un aviso temporal', () => {
    vi.useFakeTimers();
    try {
      toast('Guardado');
      expect(document.querySelector('[data-testid="toast"]')?.textContent).toBe('Guardado');
      vi.advanceTimersByTime(4000);
      expect(document.querySelector('[data-testid="toast"]')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('el menú depende del rol y marca el enlace activo', () => {
    expect(enlacesPara(null).map((e) => e.href)).toEqual(['/login', '/registro']);
    expect(enlacesPara('CONSERJERIA').map((e) => e.href)).toContain('/conserjeria/hallazgos');
    expect(enlacesPara('ALUMNO').map((e) => e.href)).not.toContain('/conserjeria/hallazgos');
    expect(esActivo('/perdidas', '/perdidas/12')).toBe(true);
    expect(esActivo('/perdidas', '/perdidasx')).toBe(false);
  });
});
