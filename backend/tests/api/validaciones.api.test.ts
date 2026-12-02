import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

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

describe('Validaciones de payload (400)', () => {
  describe('perdidas', () => {
    it('rechaza descripcion ausente', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenAlumno}`)
        .send({ categoria: 'Electrónica', zonas_posibles: ['Biblioteca'] });
      expect(res.status).toBe(400);
    });

    it('rechaza zonas_posibles vacío', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenAlumno}`)
        .send({ categoria: 'Electrónica', descripcion: 'X', zonas_posibles: [] });
      expect(res.status).toBe(400);
    });

    it('rechaza fecha con formato incorrecto', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenAlumno}`)
        .send({
          categoria: 'Electrónica',
          descripcion: 'X',
          fecha_estimada: '01/12/2026',
          zonas_posibles: ['Biblioteca'],
        });
      expect(res.status).toBe(400);
    });

    it('rechaza categoria con tipo incorrecto (número)', async () => {
      const res = await request(app)
        .post('/api/perdidas')
        .set('Authorization', `Bearer ${tokenAlumno}`)
        .send({ categoria: 123, descripcion: 'X', zonas_posibles: ['Biblioteca'] });
      expect(res.status).toBe(400);
    });
  });

  describe('hallazgos', () => {
    it('rechaza nota_privada ausente', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenConserje}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: 'X',
          zona_encuentro: 'Biblioteca',
          fecha_encuentro: '2026-12-02',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza fecha_encuentro con formato incorrecto', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenConserje}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: 'X',
          nota_privada: 'secreto',
          zona_encuentro: 'Biblioteca',
          fecha_encuentro: '02-12-2026',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza descripcion_publica vacía', async () => {
      const res = await request(app)
        .post('/api/hallazgos')
        .set('Authorization', `Bearer ${tokenConserje}`)
        .send({
          categoria: 'Electrónica',
          descripcion_publica: '   ',
          nota_privada: 'secreto',
          zona_encuentro: 'Biblioteca',
          fecha_encuentro: '2026-12-02',
        });
      expect(res.status).toBe(400);
    });
  });

  describe('reclamaciones', () => {
    it('rechaza respuesta_verificacion ausente', async () => {
      const res = await request(app)
        .post('/api/reclamaciones')
        .set('Authorization', `Bearer ${tokenAlumno}`)
        .send({
          perdida_id: '00000000-0000-0000-0000-000000000001',
          hallazgo_id: '00000000-0000-0000-0000-000000000002',
        });
      expect(res.status).toBe(400);
    });

    it('rechaza perdida_id que no es UUID', async () => {
      const res = await request(app)
        .post('/api/reclamaciones')
        .set('Authorization', `Bearer ${tokenAlumno}`)
        .send({
          perdida_id: 'no-es-uuid',
          hallazgo_id: '00000000-0000-0000-0000-000000000002',
          respuesta_verificacion: 'X',
        });
      expect(res.status).toBe(400);
    });
  });
});
