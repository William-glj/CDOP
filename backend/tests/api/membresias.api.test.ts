import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import * as membresiasRepo from '../../src/entidades/membresias.repository.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, crearEntidadConZona, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

interface EntidadFixture {
  entidadId: string;
  zonaId: string;
}

let entidadA: EntidadFixture;
let entidadB: EntidadFixture;
let clienteId: string;
let tokenCliente: string;
let tokenSuperadmin: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  entidadA = await crearEntidadConZona();
  entidadB = await crearEntidadConZona();
  const cliente = await crearUsuario('CLIENTE');
  clienteId = cliente.id;
  tokenCliente = tokenPara(cliente.id, 'CLIENTE');
  tokenSuperadmin = tokenPara('00000000-0000-4000-8000-0000000000aa', 'SUPERADMIN');
  // El cliente solo está vinculado a la entidad A.
  await membresiasRepo.asignar(clienteId, entidadA.entidadId);
});

afterAll(async () => {
  await cerrarPool();
});

describe('Membresía de cliente (N:M)', () => {
  it('el selector devuelve solo las entidades asignadas al cliente', async () => {
    const res = await request(app)
      .get('/api/entidades/activas')
      .set('Authorization', `Bearer ${tokenCliente}`);

    expect(res.status).toBe(200);
    const ids = (res.body as Array<{ id: string }>).map((e) => e.id);
    expect(ids).toContain(entidadA.entidadId);
    expect(ids).not.toContain(entidadB.entidadId);
  });

  it('el cliente puede operar en una entidad a la que está vinculado', async () => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadA.entidadId)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil', zona_id: entidadA.zonaId });

    expect(res.status).toBe(201);
  });

  it('el cliente NO puede crear pérdidas en una entidad ajena (403)', async () => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadB.entidadId)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil', zona_id: entidadB.zonaId });

    expect(res.status).toBe(403);
  });

  it('el cliente NO puede leer hallazgos de una entidad ajena (403)', async () => {
    const res = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadB.entidadId);

    expect(res.status).toBe(403);
  });

  it('el cliente NO puede listar zonas de una entidad ajena (403)', async () => {
    const res = await request(app)
      .get('/api/zonas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadB.entidadId);

    expect(res.status).toBe(403);
  });

  it('un cliente sin ninguna membresía recibe 403 al operar', async () => {
    const suelto = await crearUsuario('CLIENTE');
    const tokenSuelto = tokenPara(suelto.id, 'CLIENTE');

    const res = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenSuelto}`)
      .set('X-Entidad-Id', entidadA.entidadId);

    expect(res.status).toBe(403);
  });

  it('un cliente sin membresía ve una lista de entidades vacía', async () => {
    const suelto = await crearUsuario('CLIENTE');
    const tokenSuelto = tokenPara(suelto.id, 'CLIENTE');

    const res = await request(app)
      .get('/api/entidades/activas')
      .set('Authorization', `Bearer ${tokenSuelto}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('el SUPERADMIN vincula un cliente y este ya puede operar en la entidad', async () => {
    const nuevo = await crearUsuario('CLIENTE');

    const asignar = await request(app)
      .post(`/api/entidades/${entidadB.entidadId}/clientes`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`)
      .send({ usuario_id: nuevo.id });
    expect(asignar.status).toBe(201);

    const tokenNuevo = tokenPara(nuevo.id, 'CLIENTE');
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenNuevo}`)
      .set('X-Entidad-Id', entidadB.entidadId)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil', zona_id: entidadB.zonaId });
    expect(res.status).toBe(201);
  });

  it('el SUPERADMIN desvincula un cliente y este deja de poder operar (403)', async () => {
    const revocar = await request(app)
      .delete(`/api/entidades/${entidadA.entidadId}/clientes/${clienteId}`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(revocar.status).toBe(204);

    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenCliente}`)
      .set('X-Entidad-Id', entidadA.entidadId)
      .send({ categoria: 'Electrónica', descripcion: 'Portátil', zona_id: entidadA.zonaId });
    expect(res.status).toBe(403);
  });

  it('no se puede asignar un GESTOR como cliente de una entidad (403)', async () => {
    const gestor = await crearUsuario('GESTOR', entidadA.entidadId);

    const res = await request(app)
      .post(`/api/entidades/${entidadB.entidadId}/clientes`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`)
      .send({ usuario_id: gestor.id });
    expect(res.status).toBe(403);
  });
});
