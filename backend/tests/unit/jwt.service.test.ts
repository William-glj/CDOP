import jwt from 'jsonwebtoken';
import { describe, expect, it } from 'vitest';
import { firmarToken, verificarToken } from '../../src/auth/jwt.service.js';
import { config } from '../../src/config.js';
import { UnauthorizedError } from '../../src/http/errores.js';

describe('jwt.service', () => {
  it('firma y verifica un token con el payload esperado', () => {
    const token = firmarToken({ sub: 'u1', email: 'a@b.com', rol: 'CLIENTE', entidadId: null });
    expect(typeof token).toBe('string');

    const payload = verificarToken(token);
    expect(payload).toEqual({ sub: 'u1', email: 'a@b.com', rol: 'CLIENTE', entidadId: null });
  });

  it('firma y verifica un token de gestor con entidadId', () => {
    const token = firmarToken({ sub: 'u1', email: 'a@b.com', rol: 'GESTOR', entidadId: 'e1' });
    expect(verificarToken(token).entidadId).toBe('e1');
  });

  it('rechaza un token manipulado (firma inválida)', () => {
    const token = firmarToken({ sub: 'u1', email: 'a@b.com', rol: 'CLIENTE', entidadId: null });
    const manipulado = `${token.slice(0, -2)}xx`;
    expect(() => verificarToken(manipulado)).toThrow(UnauthorizedError);
  });

  it('rechaza un token expirado', () => {
    const expirado = jwt.sign(
      { sub: 'u1', email: 'a@b.com', rol: 'CLIENTE', entidadId: null },
      config.jwtSecret,
      { expiresIn: -1 },
    );
    expect(() => verificarToken(expirado)).toThrow(UnauthorizedError);
  });

  it('rechaza un token sin los campos requeridos (email/rol)', () => {
    const token = jwt.sign({ sub: 'u1' }, config.jwtSecret, { expiresIn: 60 });
    expect(() => verificarToken(token)).toThrow(UnauthorizedError);
  });

  it('rechaza un token con rol no válido', () => {
    const token = jwt.sign(
      { sub: 'u1', email: 'a@b.com', rol: 'ADMIN', entidadId: null },
      config.jwtSecret,
      { expiresIn: 60 },
    );
    expect(() => verificarToken(token)).toThrow(UnauthorizedError);
  });
});
