import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { config } from '../../src/config.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

let tokenAlumno: string;
let tokenConserje: string;
let alumnoId: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  const alumno = await crearUsuario('ALUMNO');
  alumnoId = alumno.id;
  tokenAlumno = tokenPara(alumnoId, 'ALUMNO');
  const conserje = await crearUsuario('CONSERJERIA');
  tokenConserje = tokenPara(conserje.id, 'CONSERJERIA');
});

afterAll(async () => {
  await cerrarPool();
});

describe('Autenticación (401)', () => {
  it('rechaza petición sin cabecera Authorization', async () => {
    const res = await request(app).get('/api/perdidas');
    expect(res.status).toBe(401);
  });

  it('rechaza token malformado', async () => {
    const res = await request(app)
      .get('/api/perdidas')
      .set('Authorization', 'Bearer token-malformado');
    expect(res.status).toBe(401);
  });

  it('rechaza token expirado', async () => {
    const expirado = jwt.sign(
      { sub: alumnoId, email: 'a@test.com', rol: 'ALUMNO' },
      config.jwtSecret,
      { expiresIn: -1 },
    );
    const res = await request(app)
      .get('/api/perdidas')
      .set('Authorization', `Bearer ${expirado}`);
    expect(res.status).toBe(401);
  });
});

describe('Autorización por rol (403)', () => {
  it('un ALUMNO no puede crear hallazgos', async () => {
    const res = await request(app)
      .post('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({
        categoria: 'Electrónica',
        descripcion_publica: 'X',
        nota_privada: 'secreto',
        zona_encuentro: 'Biblioteca',
        fecha_encuentro: '2026-12-02',
      });
    expect(res.status).toBe(403);
  });

  it('un ALUMNO no puede ver la vista administrativa de hallazgos', async () => {
    const res = await request(app)
      .get('/api/hallazgos/admin')
      .set('Authorization', `Bearer ${tokenAlumno}`);
    expect(res.status).toBe(403);
  });

  it('un ALUMNO no puede listar todas las reclamaciones', async () => {
    const res = await request(app)
      .get('/api/reclamaciones')
      .set('Authorization', `Bearer ${tokenAlumno}`);
    expect(res.status).toBe(403);
  });

  it('un ALUMNO no puede aprobar reclamaciones', async () => {
    const res = await request(app)
      .post('/api/reclamaciones/00000000-0000-0000-0000-000000000001/aprobar')
      .set('Authorization', `Bearer ${tokenAlumno}`);
    expect(res.status).toBe(403);
  });

  it('un CONSERJERIA no puede listar pérdidas de alumnos', async () => {
    const res = await request(app)
      .get('/api/perdidas')
      .set('Authorization', `Bearer ${tokenConserje}`);
    expect(res.status).toBe(403);
  });
});

describe('Recurso inexistente (404)', () => {
  it('devolver 404 al leer una pérdida inexistente', async () => {
    const res = await request(app)
      .get('/api/perdidas/00000000-0000-0000-0000-00000000dead')
      .set('Authorization', `Bearer ${tokenAlumno}`);
    expect(res.status).toBe(404);
  });

  it('devolver 404 al leer un hallazgo inexistente', async () => {
    const res = await request(app)
      .get('/api/hallazgos/00000000-0000-0000-0000-00000000dead')
      .set('Authorization', `Bearer ${tokenAlumno}`);
    expect(res.status).toBe(404);
  });
});

describe('Conflictos de negocio (409)', () => {
  it('rechaza duplicar reclamación sobre el mismo par pérdida/hallazgo', async () => {
    const perdidaRes = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({
        categoria: 'Electrónica',
        descripcion: 'Portátil negro',
        zonas_posibles: ['Biblioteca'],
      });
    const perdidaId = perdidaRes.body.id as string;

    const hallazgoRes = await request(app)
      .post('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenConserje}`)
      .send({
        categoria: 'Electrónica',
        descripcion_publica: 'Portátil negro encontrado',
        nota_privada: 'Pegatina roja',
        zona_encuentro: 'Biblioteca',
        fecha_encuentro: '2026-12-02',
      });
    const hallazgoId = hallazgoRes.body.id as string;

    const payload = {
      perdida_id: perdidaId,
      hallazgo_id: hallazgoId,
      respuesta_verificacion: 'Pegatina roja',
    };

    const primera = await request(app)
      .post('/api/reclamaciones')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send(payload);
    expect(primera.status).toBe(201);

    const segunda = await request(app)
      .post('/api/reclamaciones')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send(payload);
    expect(segunda.status).toBe(409);
  });
});
