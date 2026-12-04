import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { config } from '../../src/config.js';
import { crearContextoApi } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

let entidadId: string;
let zonaId: string;
let clienteId: string;
let tokenCliente: string;
let tokenGestor: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  const ctx = await crearContextoApi();
  entidadId = ctx.entidadId;
  zonaId = ctx.zonaId;
  clienteId = ctx.clienteId;
  tokenCliente = ctx.tokenCliente;
  tokenGestor = ctx.tokenGestor;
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
      { sub: clienteId, email: 'a@test.com', rol: 'CLIENTE', entidadId: null },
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
  it('un CLIENTE no puede crear hallazgos', async () => {
    const res = await request(app)
      .post('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .send({
        categoria: 'Electrónica',
        descripcion_publica: 'X',
        nota_privada: 'secreto',
        zona_id: zonaId,
        fecha_encuentro: '2026-12-02',
      });
    expect(res.status).toBe(403);
  });

  it('un CLIENTE no puede ver la vista administrativa de hallazgos', async () => {
    const res = await request(app)
      .get('/api/hallazgos/admin')
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(res.status).toBe(403);
  });

  it('un CLIENTE no puede listar todas las reclamaciones', async () => {
    const res = await request(app)
      .get('/api/reclamaciones')
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(res.status).toBe(403);
  });

  it('un CLIENTE no puede aprobar reclamaciones', async () => {
    const res = await request(app)
      .post('/api/reclamaciones/00000000-0000-0000-0000-000000000001/aprobar')
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(res.status).toBe(403);
  });

  it('un GESTOR no puede listar pérdidas de clientes', async () => {
    const res = await request(app)
      .get('/api/perdidas')
      .set('Authorization', `Bearer ${tokenGestor}`);
    expect(res.status).toBe(403);
  });
});

describe('Aislamiento multi-tenant (403/400)', () => {
  it('un GESTOR de otra entidad no puede ver las reclamaciones de esta entidad', async () => {
    // Crea una segunda entidad con su propio gestor.
    const otro = await crearContextoApi();
    // Registra un hallazgo y una reclamación en la entidad original.
    const hallazgoRes = await request(app)
      .post('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenGestor}`)
      .send({
        categoria: 'Electrónica',
        descripcion_publica: 'Portátil',
        nota_privada: 'secreto',
        zona_id: zonaId,
        fecha_encuentro: '2026-12-02',
      });
    expect(hallazgoRes.status).toBe(201);

    const perdidaRes = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil', zona_id: zonaId });
    expect(perdidaRes.status).toBe(201);

    const recRes = await request(app)
      .post('/api/reclamaciones')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId)
      .send({
        perdida_id: perdidaRes.body.id,
        hallazgo_id: hallazgoRes.body.id,
        respuesta_verificacion: 'secreto',
      });
    expect(recRes.status).toBe(201);

    // El gestor de la otra entidad intenta leer el detalle de la reclamación.
    const detalleRes = await request(app)
      .get(`/api/reclamaciones/${recRes.body.id}`)
      .set('Authorization', `Bearer ${otro.tokenGestor}`);
    expect(detalleRes.status).toBe(403);
  });

  it('un CLIENTE sin X-Entidad-Id no puede operar (400)', async () => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil', zona_id: zonaId });
    expect(res.status).toBe(400);
  });
});

describe('Recurso inexistente (404)', () => {
  it('devolver 404 al leer una pérdida inexistente', async () => {
    const res = await request(app)
      .get('/api/perdidas/00000000-0000-0000-0000-00000000dead')
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(res.status).toBe(404);
  });

  it('devolver 404 al leer un hallazgo inexistente', async () => {
    const res = await request(app)
      .get('/api/hallazgos/00000000-0000-0000-0000-00000000dead')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId);
    expect(res.status).toBe(404);
  });
});

describe('Conflictos de negocio (409)', () => {
  it('rechaza duplicar reclamación sobre el mismo hallazgo', async () => {
    const perdidaRes = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil negro', zona_id: zonaId });
    const perdidaId = perdidaRes.body.id as string;

    const hallazgoRes = await request(app)
      .post('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenGestor}`)
      .send({
        categoria: 'Electrónica',
        descripcion_publica: 'Portátil negro encontrado',
        nota_privada: 'Pegatina roja',
        zona_id: zonaId,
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
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId)
      .send(payload);
    expect(primera.status).toBe(201);

    const segunda = await request(app)
      .post('/api/reclamaciones')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId)
      .send(payload);
    expect(segunda.status).toBe(409);
  });
});
