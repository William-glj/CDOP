import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { crearContextoApi } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

const SECRETO = 'NOTA-PRIVADA-SECRETA-12345';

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

async function crearHallazgoConSecreto(): Promise<string> {
  const res = await request(app)
    .post('/api/hallazgos')
    .set('Authorization', `Bearer ${tokenGestor}`)
    .send({
      categoria: 'Electrónica',
      descripcion_publica: 'Portátil negro encontrado',
      nota_privada: SECRETO,
      zona_id: zonaId,
      fecha_encuentro: '2026-12-02',
    });
  expect(res.status).toBe(201);
  expect(res.body.nota_privada).toBe(SECRETO);
  return res.body.id as string;
}

describe('Auditoría de fuga de nota_privada', () => {
  it('el listado público de hallazgos no filtra nota_privada', async () => {
    await crearHallazgoConSecreto();

    const res = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId);

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(SECRETO);
    expect(JSON.stringify(res.body)).not.toContain('nota_privada');
  });

  it('el hallazgo individual público no filtra nota_privada', async () => {
    const id = await crearHallazgoConSecreto();

    const res = await request(app)
      .get(`/api/hallazgos/${id}`)
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId);

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(SECRETO);
    expect(res.body).not.toHaveProperty('nota_privada');
  });

  it('las coincidencias del cliente no filtran nota_privada', async () => {
    await crearHallazgoConSecreto();

    const perdidaRes = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId)
      .send({
        categoria: 'Electrónica',
        descripcion: 'Portátil negro',
        zona_id: zonaId,
      });
    const perdidaId = perdidaRes.body.id as string;

    const res = await request(app)
      .get(`/api/coincidencias/perdidas/${perdidaId}`)
      .set('Authorization', `Bearer ${tokenCliente}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain(SECRETO);
    expect(JSON.stringify(res.body)).not.toContain('nota_privada');
  });

  it('un cliente no puede acceder al detalle admin (que incluye nota_privada)', async () => {
    const id = await crearHallazgoConSecreto();

    const res = await request(app)
      .get(`/api/hallazgos/admin/${id}`)
      .set('Authorization', `Bearer ${tokenCliente}`);

    expect(res.status).toBe(403);
  });
});
