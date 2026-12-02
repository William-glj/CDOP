import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

const SECRETO = 'NOTA-PRIVADA-SECRETA-12345';

let tokenAlumno: string;
let tokenConserje: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  const alumno = await crearUsuario('ALUMNO');
  tokenAlumno = tokenPara(alumno.id, 'ALUMNO');
  const conserje = await crearUsuario('CONSERJERIA');
  tokenConserje = tokenPara(conserje.id, 'CONSERJERIA');
});

afterAll(async () => {
  await cerrarPool();
});

async function crearHallazgoConSecreto(): Promise<string> {
  const res = await request(app)
    .post('/api/hallazgos')
    .set('Authorization', `Bearer ${tokenConserje}`)
    .send({
      categoria: 'Electrónica',
      descripcion_publica: 'Portátil negro encontrado',
      nota_privada: SECRETO,
      zona_encuentro: 'Biblioteca',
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
      .set('Authorization', `Bearer ${tokenAlumno}`);

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(SECRETO);
    expect(JSON.stringify(res.body)).not.toContain('nota_privada');
  });

  it('el hallazgo individual público no filtra nota_privada', async () => {
    const id = await crearHallazgoConSecreto();

    const res = await request(app)
      .get(`/api/hallazgos/${id}`)
      .set('Authorization', `Bearer ${tokenAlumno}`);

    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain(SECRETO);
    expect(res.body).not.toHaveProperty('nota_privada');
  });

  it('las coincidencias del alumno no filtran nota_privada', async () => {
    await crearHallazgoConSecreto();

    const perdidaRes = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({
        categoria: 'Electrónica',
        descripcion: 'Portátil negro',
        zonas_posibles: ['Biblioteca'],
      });
    const perdidaId = perdidaRes.body.id as string;

    const res = await request(app)
      .get(`/api/coincidencias/perdidas/${perdidaId}`)
      .set('Authorization', `Bearer ${tokenAlumno}`);

    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(JSON.stringify(res.body)).not.toContain(SECRETO);
    expect(JSON.stringify(res.body)).not.toContain('nota_privada');
  });

  it('un alumno no puede acceder al detalle admin (que incluye nota_privada)', async () => {
    const id = await crearHallazgoConSecreto();

    const res = await request(app)
      .get(`/api/hallazgos/admin/${id}`)
      .set('Authorization', `Bearer ${tokenAlumno}`);

    expect(res.status).toBe(403);
  });
});
