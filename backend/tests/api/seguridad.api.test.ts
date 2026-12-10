import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { MAX_INTENTOS_LOGIN } from '../../src/auth/limiteLogin.js';
import { crearContextoApi, crearUsuario, tokenPara, type ContextoApi } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

const UUID_INEXISTENTE = '99999999-9999-4999-8999-999999999999';

let ctx: ContextoApi;
let tokenSuperadmin: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  ctx = await crearContextoApi();
  tokenSuperadmin = tokenPara('00000000-0000-4000-8000-0000000000aa', 'SUPERADMIN');
});

afterAll(async () => {
  await cerrarPool();
});

async function suspender(entidadId: string): Promise<void> {
  const res = await request(app)
    .post(`/api/entidades/${entidadId}/suspender`)
    .set('Authorization', `Bearer ${tokenSuperadmin}`);
  expect(res.status).toBe(200);
}

describe('Entidad suspendida', () => {
  it('el cliente no puede consultar ni reportar en una entidad suspendida (403) y vuelve a poder al reactivarla', async () => {
    await suspender(ctx.entidadId);

    const listado = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${ctx.tokenCliente}`)
      .set('X-Entidad-Id', ctx.entidadId);
    expect(listado.status).toBe(403);
    expect(listado.body.codigo).toBe('ENTIDAD_SUSPENDIDA');

    const alta = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${ctx.tokenCliente}`)
      .set('X-Entidad-Id', ctx.entidadId)
      .send({ categoria: 'Ropa', descripcion: 'Abrigo verde', zona_id: ctx.zonaId });
    expect(alta.status).toBe(403);

    const reactivada = await request(app)
      .post(`/api/entidades/${ctx.entidadId}/reactivar`)
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(reactivada.status).toBe(200);

    const otraVez = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${ctx.tokenCliente}`)
      .set('X-Entidad-Id', ctx.entidadId);
    expect(otraVez.status).toBe(200);
  });

  it('el gestor de una entidad suspendida no puede operar (403)', async () => {
    await suspender(ctx.entidadId);

    const hallazgos = await request(app)
      .get('/api/hallazgos/admin')
      .set('Authorization', `Bearer ${ctx.tokenGestor}`);
    expect(hallazgos.status).toBe(403);
    expect(hallazgos.body.codigo).toBe('ENTIDAD_SUSPENDIDA');

    const zona = await request(app)
      .post('/api/zonas')
      .set('Authorization', `Bearer ${ctx.tokenGestor}`)
      .send({ nombre: 'Patio' });
    expect(zona.status).toBe(403);
  });

  it('el gestor suspendido sigue pudiendo ver su entidad (para mostrar el aviso)', async () => {
    await suspender(ctx.entidadId);

    const res = await request(app)
      .get('/api/entidades/mi')
      .set('Authorization', `Bearer ${ctx.tokenGestor}`);
    expect(res.status).toBe(200);
    expect(res.body.activa).toBe(false);
  });

  it('el superadmin sigue pudiendo supervisar una entidad suspendida', async () => {
    await suspender(ctx.entidadId);

    const res = await request(app)
      .get('/api/hallazgos/admin')
      .set('Authorization', `Bearer ${tokenSuperadmin}`);
    expect(res.status).toBe(200);
  });
});

describe('Identificadores mal formados', () => {
  it('rechaza una cabecera X-Entidad-Id que no es un UUID (400, no 500)', async () => {
    const res = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${ctx.tokenCliente}`)
      .set('X-Entidad-Id', 'no-es-un-uuid');
    expect(res.status).toBe(400);
  });

  it('un UUID bien formado pero ajeno al cliente sigue dando 403', async () => {
    const res = await request(app)
      .get('/api/hallazgos')
      .set('Authorization', `Bearer ${ctx.tokenCliente}`)
      .set('X-Entidad-Id', UUID_INEXISTENTE);
    expect(res.status).toBe(403);
  });

  it.each([
    ['GET', '/api/hallazgos/admin/hola'],
    ['GET', '/api/reclamaciones/hola'],
    ['GET', '/api/coincidencias/hallazgos/hola'],
    ['PATCH', '/api/zonas/hola'],
  ])('%s %s con un id mal formado responde 400 (no 500)', async (metodo, ruta) => {
    const peticion = metodo === 'GET' ? request(app).get(ruta) : request(app).patch(ruta).send({ nombre: 'X' });
    const res = await peticion.set('Authorization', `Bearer ${ctx.tokenGestor}`);
    expect(res.status).toBe(400);
  });

  it('un id con formato válido que no existe responde 404', async () => {
    const res = await request(app)
      .get(`/api/hallazgos/admin/${UUID_INEXISTENTE}`)
      .set('Authorization', `Bearer ${ctx.tokenGestor}`);
    expect(res.status).toBe(404);
  });
});

describe('Cabeceras de seguridad', () => {
  it('no revela la tecnología del servidor y envía cabeceras defensivas', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeDefined();
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
  });
});

describe('Límite de intentos de login', () => {
  it(`tras ${MAX_INTENTOS_LOGIN} intentos fallidos bloquea ese email con 429`, async () => {
    const credenciales = { email: 'atacado@test.com', password: 'Incorrecta123!' };
    for (let intento = 0; intento < MAX_INTENTOS_LOGIN; intento += 1) {
      const res = await request(app).post('/api/auth/login').send(credenciales);
      expect(res.status).toBe(401);
    }

    const bloqueado = await request(app).post('/api/auth/login').send(credenciales);
    expect(bloqueado.status).toBe(429);
    expect(bloqueado.body.error).toMatch(/Demasiados intentos/);

    // Otro email desde la misma IP no se ve afectado.
    const otro = await request(app)
      .post('/api/auth/login')
      .send({ email: 'otra-persona@test.com', password: 'Incorrecta123!' });
    expect(otro.status).toBe(401);
  });

  it('los inicios de sesión correctos no cuentan para el límite', async () => {
    const usuario = await crearUsuario('CLIENTE');
    for (let intento = 0; intento < MAX_INTENTOS_LOGIN + 2; intento += 1) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: usuario.email, password: 'Password123!' });
      expect(res.status).toBe(200);
    }
  });
});
