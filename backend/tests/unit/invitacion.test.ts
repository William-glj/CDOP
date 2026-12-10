import { describe, expect, it } from 'vitest';
import {
  codigoInvitacion,
  esCodigoValido,
  formatearCodigo,
  normalizarCodigo,
} from '../../src/entidades/invitacion.js';

const ENTIDAD = { id: '10000000-0000-4000-8000-000000000001', slug: 'instituto-demo' };

describe('Código de invitación', () => {
  it('es determinista: la misma entidad siempre da el mismo código', () => {
    expect(codigoInvitacion(ENTIDAD)).toBe(codigoInvitacion({ ...ENTIDAD }));
  });

  it('tiene 8 caracteres del alfabeto Crockford (sin I, L, O ni U)', () => {
    const codigo = codigoInvitacion(ENTIDAD);
    expect(codigo).toMatch(/^[0-9A-HJKMNP-TV-Z]{8}$/);
    expect(esCodigoValido(codigo)).toBe(true);
  });

  it('cambia si cambia el slug o la entidad (forma de regenerarlo)', () => {
    const original = codigoInvitacion(ENTIDAD);
    expect(codigoInvitacion({ ...ENTIDAD, slug: 'instituto-demo-2' })).not.toBe(original);
    expect(codigoInvitacion({ ...ENTIDAD, id: '10000000-0000-4000-8000-000000000002' })).not.toBe(original);
  });

  it('se muestra como XXXX-XXXX', () => {
    expect(formatearCodigo('ABCD2345')).toBe('ABCD-2345');
  });

  it('normaliza lo que escribe el usuario: minúsculas, guiones, espacios y letras confundibles', () => {
    expect(normalizarCodigo(' abcd-2345 ')).toBe('ABCD2345');
    expect(normalizarCodigo('oil0 ilo1')).toBe('01101101');
    expect(normalizarCodigo(formatearCodigo(codigoInvitacion(ENTIDAD)).toLowerCase())).toBe(
      codigoInvitacion(ENTIDAD),
    );
  });

  it('rechaza textos con la forma equivocada', () => {
    expect(esCodigoValido('ABC')).toBe(false);
    expect(esCodigoValido('ABCDEFGHI')).toBe(false);
    expect(esCodigoValido('ABCD234U')).toBe(false);
  });
});
