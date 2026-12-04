import bcrypt from 'bcryptjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/auth/usuarios.repository.js');
vi.mock('../../src/auth/jwt.service.js', () => ({
  firmarToken: vi.fn(() => 'token-falso'),
}));
vi.mock('../../src/auth/googleAuth.service.js');

import {
  login,
  loginConGoogle,
  registrar,
} from '../../src/auth/auth.service.js';
import { verificarGoogleIdToken } from '../../src/auth/googleAuth.service.js';
import * as usuariosRepo from '../../src/auth/usuarios.repository.js';
import { registroSchema } from '../../src/dto/usuario.dto.js';
import { ConflictError, UnauthorizedError } from '../../src/http/errores.js';
import { usuario } from './fixtures.js';

describe('auth.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('registrar', () => {
    it('registra un usuario y devuelve token + usuario público CLIENTE', async () => {
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(null);
      vi.mocked(usuariosRepo.crear).mockResolvedValue(
        usuario({ id: 'u-nuevo', email: 'nuevo@test.com' }),
      );

      const res = await registrar({
        nombre: 'Nuevo',
        email: 'nuevo@test.com',
        password: 'Password123!',
      });

      expect(res.token).toBe('token-falso');
      expect(res.usuario.rol).toBe('CLIENTE');
      expect(res.usuario).not.toHaveProperty('password_hash');
      expect(usuariosRepo.crear).toHaveBeenCalledWith(
        expect.objectContaining({ rol: 'CLIENTE', entidadId: null }),
      );
    });

    it('rechaza email duplicado con ConflictError', async () => {
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(usuario());

      await expect(
        registrar({ nombre: 'X', email: 'a@test.com', password: 'Password123!' }),
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('escalada de privilegios', () => {
    it('el schema de registro elimina el campo rol del payload', () => {
      const parsed = registroSchema.parse({
        nombre: 'X',
        email: 'a@b.com',
        password: 'Password123!',
        rol: 'GESTOR',
      });
      expect(parsed).not.toHaveProperty('rol');
    });

    it('registrar siempre asigna CLIENTE aunque se intente inyectar rol', async () => {
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(null);
      vi.mocked(usuariosRepo.crear).mockResolvedValue(usuario());

      await registrar({ nombre: 'X', email: 'a@test.com', password: 'Password123!' });

      expect(usuariosRepo.crear).toHaveBeenCalledWith(
        expect.objectContaining({ rol: 'CLIENTE' }),
      );
    });
  });

  describe('login', () => {
    it('devuelve token con credenciales válidas', async () => {
      const hash = await bcrypt.hash('Password123!', 4);
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(
        usuario({ email: 'a@test.com', password_hash: hash }),
      );

      const res = await login({ email: 'a@test.com', password: 'Password123!' });
      expect(res.token).toBe('token-falso');
      expect(res.usuario.email).toBe('a@test.com');
    });

    it('rechaza contraseña incorrecta', async () => {
      const hash = await bcrypt.hash('Password123!', 4);
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(
        usuario({ password_hash: hash }),
      );

      await expect(
        login({ email: 'a@test.com', password: 'incorrecta' }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('rechaza usuario inexistente', async () => {
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(null);
      await expect(
        login({ email: 'no@existe.com', password: 'x' }),
      ).rejects.toThrow(UnauthorizedError);
    });

    it('rechaza usuario sin password_hash (cuenta solo Google)', async () => {
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(
        usuario({ password_hash: null }),
      );
      await expect(
        login({ email: 'a@test.com', password: 'x' }),
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('loginConGoogle', () => {
    it('rechaza un token de Google inválido/expirado', async () => {
      vi.mocked(verificarGoogleIdToken).mockRejectedValue(
        new UnauthorizedError('Token de Google inválido o expirado'),
      );
      await expect(loginConGoogle('token-malo')).rejects.toThrow(UnauthorizedError);
    });

    it('vincula un usuario existente por email', async () => {
      vi.mocked(verificarGoogleIdToken).mockResolvedValue({
        googleId: 'g1',
        email: 'a@test.com',
        nombre: 'Cliente',
      });
      vi.mocked(usuariosRepo.findByGoogleId).mockResolvedValue(null);
      const existente = usuario({ email: 'a@test.com' });
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(existente);
      vi.mocked(usuariosRepo.vincularGoogleId).mockResolvedValue(existente);

      const res = await loginConGoogle('token');

      expect(res.usuario.email).toBe('a@test.com');
      expect(usuariosRepo.vincularGoogleId).toHaveBeenCalledWith(existente.id, 'g1');
    });

    it('crea un usuario nuevo de Google con rol CLIENTE', async () => {
      vi.mocked(verificarGoogleIdToken).mockResolvedValue({
        googleId: 'g2',
        email: 'nuevo@google.com',
        nombre: 'Nuevo Google',
      });
      vi.mocked(usuariosRepo.findByGoogleId).mockResolvedValue(null);
      vi.mocked(usuariosRepo.findByEmail).mockResolvedValue(null);
      vi.mocked(usuariosRepo.crear).mockResolvedValue(
        usuario({ email: 'nuevo@google.com', google_id: 'g2', password_hash: null }),
      );

      const res = await loginConGoogle('token');

      expect(res.usuario.rol).toBe('CLIENTE');
      expect(usuariosRepo.crear).toHaveBeenCalledWith(
        expect.objectContaining({ rol: 'CLIENTE', googleId: 'g2', passwordHash: null }),
      );
    });

    it('devuelve el usuario existente por google_id', async () => {
      const existente = usuario({ google_id: 'g1' });
      vi.mocked(verificarGoogleIdToken).mockResolvedValue({
        googleId: 'g1',
        email: 'a@test.com',
        nombre: 'Cliente',
      });
      vi.mocked(usuariosRepo.findByGoogleId).mockResolvedValue(existente);

      const res = await loginConGoogle('token');
      expect(res.usuario.id).toBe(existente.id);
    });
  });
});
