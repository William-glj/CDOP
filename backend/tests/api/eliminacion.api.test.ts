import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import * as membresiasRepo from '../../src/entidades/membresias.repository.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, crearEntidadConZona, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

let entidadId: string;
let zonaId: string;
let tokenCliente: string;
let tokenGestor: string;
let tokenSuperadmin: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  const ctx = await crearEntidadConZona();
  entidadId = ctx.entidadId;
  zonaId = ctx.zonaId;
  const cliente = await crearUsuario('CLIENTE');
  const gestor = await crearUsuario('GESTOR', entidadId);
  await membresiasRepo.asignar(cliente.id, entidadId);
  tokenCliente = tokenPara(cliente.id, 'CLIENTE');
  tokenGestor = tokenPara(gestor.id, 'GESTOR', entidadId);
  tokenSuperadmin = tokenPara('00000000-0000-4000-8000-0000000000aa', 'SUPERADMIN');
});

afterAll(async () => {
  await cerrarPool();
});

async function crearHallazgo(): Promise<string> {
  const res = await request(app)
    .post('/api/hallazgos')
    .set('Authorization', `Bearer ${tokenGestor}`)
    .send({
      categoria: 'Electrónica',
      descripcion_publica: 'Portátil negro',
      nota_privada: 'secreto',
      zona_id: zonaId,
      fecha_encuentro: '2026-12-02',
    });
  expect(res.status).toBe(201);
  return res.body.id as string;
}

async function crearPerdida(): Promise<string> {
  const res = await request(app)
    .post('/api/perdidas')
    .set('Authorization', `Bearer ${tokenCliente}`)
    .set('X-Entidad-Id', entidadId)
    .send({ categoria: 'Electrónica', descripcion: 'Portátil negro', zona_id: zonaId });
  expect(res.status).toBe(201);
  return res.body.id as string;
}

async function crearReclamacion(hallazgoId: string, perdidaId: string): Promise<string> {
  const res = await request(app)
    .post('/api/reclamaciones')
    .set('Authorization', `Bearer ${tokenCliente}`)
    .set('X-Entidad-Id', entidadId)
    .send({ hallazgo_id: hallazgoId, perdida_id: perdidaId, respuesta_verificacion: 'secreto' });
  expect(res.status).toBe(201);
  return res.body.id as string;
}

describe('Eliminación de registros (SUPERADMIN)', () => {
  it('elimina una pérdida y desvincula su reclamación (perdida_id = null)', async () => {
    const hallazgoId = await crearHallazgo();
    const perdidaId = await crearPerdida();
    const reclamacionId = await crearReclamacion(hallazgoId, perdidaId);

    const del = await request(app)
      .delete(`/api/perdidas/${perdidaId}`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(del.status).toBe(204);

    // La pérdida ya no existe.
    const leer = await request(app)
      .get(`/api/perdidas/${perdidaId}`)
      .set('Authorization', `Bearer ${tokenCliente}`);
    expect(leer.status).toBe(404);

    // La reclamación sobrevive pero queda sin pérdida asociada (sin huérfanos).
    const detalle = await request(app)
      .get(`/api/reclamaciones/${reclamacionId}`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(detalle.status).toBe(200);
    expect(detalle.body.perdida).toBeNull();
  });

  it('elimina un hallazgo y sus reclamaciones en cascada', async () => {
    const hallazgoId = await crearHallazgo();
    const perdidaId = await crearPerdida();
    const reclamacionId = await crearReclamacion(hallazgoId, perdidaId);

    const del = await request(app)
      .delete(`/api/hallazgos/${hallazgoId}`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(del.status).toBe(204);

    const detalle = await request(app)
      .get(`/api/reclamaciones/${reclamacionId}`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(detalle.status).toBe(404);
  });

  it('elimina una reclamación', async () => {
    const hallazgoId = await crearHallazgo();
    const perdidaId = await crearPerdida();
    const reclamacionId = await crearReclamacion(hallazgoId, perdidaId);

    const del = await request(app)
      .delete(`/api/reclamaciones/${reclamacionId}`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(del.status).toBe(204);
  });

  it('devuelve 404 al eliminar un registro inexistente', async () => {
    const res = await request(app)
      .delete('/api/perdidas/00000000-0000-0000-0000-00000000dead')
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(res.status).toBe(404);
  });

  it('rechaza a un GESTOR y a un CLIENTE (403)', async () => {
    const perdidaId = await crearPerdida();

    const gestor = await request(app)
      .delete(`/api/perdidas/${perdidaId}`)
      .set('Authorization', `Bearer ${tokenGestor}`);
    expect(gestor.status).toBe(403);

    const cliente = await request(app)
      .delete(`/api/perdidas/${perdidaId}`)
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadId);
    expect(cliente.status).toBe(403);
  });
});
