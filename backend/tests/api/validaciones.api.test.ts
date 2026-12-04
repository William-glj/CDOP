import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { crearContextoApi } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

let entidadId: string;
let zonaId: string;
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
  tokenCliente = ctx.tokenCliente;
  tokenGestor = ctx.tokenGestor;
});

afterAll(async () => {
  await cerrarPool();
});

describe('Validaciones de payload (400)', () => {
  describe('perdidas', () => {
    it('rechaza descripcion ausente', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({ categoria: 'Electrónica', zona_id: zonaId });
      expect(res.status).toBe(400);
    });

    it('rechaza zona_id que no es UUID', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({ categoria: 'Electrónica', descripcion: 'X', zona_id: 'no-es-uuid' });
      expect(res.status).toBe(400);
    });

    it('rechaza fecha con formato incorrecto', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({
          categoria: 'Electrónica',
          descripcion: 'X',
          fecha_estimada: '01/12/2026',
          zona_id: zonaId,
        });
      expect(res.status).toBe(400);
    });

    it('rechaza categoria con tipo incorrecto (número)', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({ categoria: 123, descripcion: 'X', zona_id: zonaId });
      expect(res.status).toBe(400);
    });
  });

  describe('hallazgos', () => {
    it('rechaza nota_privada ausente', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenGestor}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: 'X',
          zona_id: zonaId,
          fecha_encuentro: '2026-12-02',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza zona_id ausente', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenGestor}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: 'X',
          nota_privada: 'secreto',
          fecha_encuentro: '2026-12-02',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza fecha_encuentro con formato incorrecto', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenGestor}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: 'X',
          nota_privada: 'secreto',
          zona_id: zonaId,
          fecha_encuentro: '02-12-2026',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza descripcion_publica vacía', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenGestor}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: '   ',
          nota_privada: 'secreto',
          zona_id: zonaId,
          fecha_encuentro: '2026-12-02',
        });
      expect(res.status).toBe(400);
    });
  });

  describe('reclamaciones', () => {
    it('rechaza respuesta_verificacion ausente', async () => {
      const res = await request(app)
        .post('/api/reclamaciones')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({
          perdida_id: '00000000-0000-0000-0000-000000000001',
          hallazgo_id: '00000000-0000-0000-0000-000000000002',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza perdida_id que no es UUID', async () => {
      const res = await request(app)
        .post('/api/reclamaciones')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({
          perdida_id: 'no-es-uuid',
          hallazgo_id: '00000000-0000-0000-0000-000000000002',
          respuesta_verificacion: 'X',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza hallazgo_id que no es UUID', async () => {
      const res = await request(app)
        .post('/api/reclamaciones')
        .set('Authorization', `Bearer ${tokenCliente}`)
        .set('X-Entidad-Id', entidadId)
        .send({
          hallazgo_id: 'no-es-uuid',
          respuesta_verificacion: 'X',
        });
      expect(res.status).toBe(400);
    });
  });
});
