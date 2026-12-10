import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { crearContextoApi, crearUsuario, tokenPara, type ContextoApi } from '../helpers/api.js';
import { cerrarPool, crearEntidadConZona, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

let ctx: ContextoApi;
let tokenSuperadmin: string;
let tokenNuevo: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  ctx = await crearContextoApi();
  tokenSuperadmin = tokenPara('00000000-0000-4000-8000-0000000000aa', 'SUPERADMIN');
  // Cliente recién registrado: todavía no pertenece a ningún centro.
  const nuevo = await crearUsuario('CLIENTE');
  tokenNuevo = tokenPara(nuevo.id, 'CLIENTE');
});

afterAll(async () => {
  await cerrarPool();
});

async function codigoDelGestor(): Promise<string> {
  const res = await request(app)
    .get('/api/entidades/mi/invitacion')
    .set('Authorization', `Bearer ${ctx.tokenGestor}`);
  expect(res.status).toBe(200);
  expect(res.body.codigo).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  return res.body.codigo as string;
}

describe('Unirse a un centro con código de invitación', () => {
  it('el gestor obtiene el código y un cliente nuevo se une con él', async () => {
    const codigo = await codigoDelGestor();

    const antes = await request(app).get('/api/entidades/activas').set('Authorization', `Bearer ${tokenNuevo}`);
    expect(antes.body).toEqual([]);

    const union = await request(app)
      .post('/api/entidades/unirse')
      .set('Authorization', `Bearer ${tokenNuevo}`)
      .send({ codigo });
    expect(union.status).toBe(200);
    expect(union.body).toMatchObject({ id: ctx.entidadId });
    expect(union.body).not.toHaveProperty('activa');

    const despues = await request(app).get('/api/entidades/activas').set('Authorization', `Bearer ${tokenNuevo}`);
    expect((despues.body as Array<{ id: string }>).map((e) => e.id)).toEqual([ctx.entidadId]);

    // Ya puede operar en el centro.
    const catalogo = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenNuevo}`)
      .set('X-Entidad-Id', ctx.entidadId);
    expect(catalogo.status).toBe(200);
  });

  it('acepta el código en minúsculas y sin guion, y es idempotente', async () => {
    const codigo = (await codigoDelGestor()).replace('-', '').toLowerCase();
    for (let vez = 0; vez < 2; vez += 1) {
      const res = await request(app)
        .post('/api/entidades/unirse')
        .set('Authorization', `Bearer ${tokenNuevo}`)
        .send({ codigo });
      expect(res.status).toBe(200);
    }
    const lista = await request(app).get('/api/entidades/activas').set('Authorization', `Bearer ${tokenNuevo}`);
    expect(lista.body).toHaveLength(1);
  });

  it('un código inexistente responde 404 y uno vacío 400', async () => {
    const inexistente = await request(app)
      .post('/api/entidades/unirse')
      .set('Authorization', `Bearer ${tokenNuevo}`)
      .send({ codigo: 'ZZZZ-ZZZZ' });
    expect(inexistente.status).toBe(404);

    const vacio = await request(app)
      .post('/api/entidades/unirse')
      .set('Authorization', `Bearer ${tokenNuevo}`)
      .send({ codigo: '' });
    expect(vacio.status).toBe(400);
  });

  it('no permite unirse a un centro suspendido (403)', async () => {
    const codigo = await codigoDelGestor();
    await request(app)
      .post(`/api/entidades/${ctx.entidadId}/suspender`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`)
      .expect(200);

    const res = await request(app)
      .post('/api/entidades/unirse')
      .set('Authorization', `Bearer ${tokenNuevo}`)
      .send({ codigo });
    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('ENTIDAD_SUSPENDIDA');
  });

  it('solo los clientes pueden unirse con código (403 para el gestor)', async () => {
    const codigo = await codigoDelGestor();
    const res = await request(app)
      .post('/api/entidades/unirse')
      .set('Authorization', `Bearer ${ctx.tokenGestor}`)
      .send({ codigo });
    expect(res.status).toBe(403);
  });

  it('cada entidad tiene su propio código y el superadmin puede consultarlo', async () => {
    const otra = await crearEntidadConZona();
    const propio = await request(app)
      .get(`/api/entidades/${ctx.entidadId}/invitacion`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    const ajeno = await request(app)
      .get(`/api/entidades/${otra.entidadId}/invitacion`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(propio.status).toBe(200);
    expect(propio.body.codigo).toBe(await codigoDelGestor());
    expect(ajeno.body.codigo).not.toBe(propio.body.codigo);

    // El gestor no puede pedir el código de otra entidad por la ruta del superadmin.
    const prohibido = await request(app)
      .get(`/api/entidades/${otra.entidadId}/invitacion`)
      .set('Authorization', `Bearer ${ctx.tokenGestor}`);
    expect(prohibido.status).toBe(403);
  });
});
