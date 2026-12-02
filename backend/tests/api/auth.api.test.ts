import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
});

afterAll(async () => {
  await cerrarPool();
});

describe('API /api/auth', () => {
  it('registra un usuario con rol ALUMNO por defecto (201)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'Alumno',
      email: 'alumno@test.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.usuario.rol).toBe('ALUMNO');
    expect(res.body.usuario).not.toHaveProperty('password_hash');
    expect(res.body.usuario).not.toHaveProperty('google_id');
  });

  it('ignora el campo rol enviado por el cliente (bloqueo de escalada)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'Atacante',
      email: 'atacante@test.com',
      password: 'Password123!',
      rol: 'CONSERJERIA',
    });

    expect(res.status).toBe(201);
    expect(res.body.usuario.rol).toBe('ALUMNO');
  });

  it('rechaza email con formato inválido (400)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'X',
      email: 'no-es-un-email',
      password: 'Password123!',
    });
    expect(res.status).toBe(400);
  });

  it('rechaza contraseña demasiado corta (400)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'X',
      email: 'corto@test.com',
      password: '123',
    });
    expect(res.status).toBe(400);
  });

  it('rechaza campos obligatorios ausentes (400)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'X',
    });
    expect(res.status).toBe(400);
  });

  it('rechaza email duplicado (409)', async () => {
    const payload = {
      nombre: 'X',
      email: 'dup@test.com',
      password: 'Password123!',
    };
    await request(app).post('/api/auth/registro').send(payload);
    const res = await request(app).post('/api/auth/registro').send(payload);
    expect(res.status).toBe(409);
  });

  it('hace login con credenciales válidas (200)', async () => {
    await request(app).post('/api/auth/registro').send({
      nombre: 'X',
      email: 'login@test.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'login@test.com',
      password: 'Password123!',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rechaza login con contraseña incorrecta (401)', async () => {
    await request(app).post('/api/auth/registro').send({
      nombre: 'X',
      email: 'login2@test.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'login2@test.com',
      password: 'incorrecta',
    });
    expect(res.status).toBe(401);
  });

  it('rechaza login con usuario inexistente (401)', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'nadie@test.com',
      password: 'Password123!',
    });
    expect(res.status).toBe(401);
  });

  it('rechaza login de Google sin idToken (400)', async () => {
    const res = await request(app).post('/api/auth/google').send({});
    expect(res.status).toBe(400);
  });

  it('rechaza login de Google con idToken vacío (400)', async () => {
    const res = await request(app).post('/api/auth/google').send({ idToken: '' });
    expect(res.status).toBe(400);
  });
});
