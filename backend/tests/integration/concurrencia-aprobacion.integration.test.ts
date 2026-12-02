import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import * as hallazgosRepo from '../../src/hallazgos/hallazgos.repository.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import * as reclamacionesRepo from '../../src/reclamaciones/reclamaciones.repository.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
});

afterAll(async () => {
  await cerrarPool();
});

describe('Concurrencia en aprobación de reclamaciones', () => {
  it('dos aprobaciones simultáneas sobre el mismo hallazgo: una gana y la otra se rechaza', async () => {
    const alumno = await crearUsuario('ALUMNO');
    const conserje = await crearUsuario('CONSERJERIA');
    const tokenConserje = tokenPara(conserje.id, 'CONSERJERIA');

    // Dos pérdidas del mismo alumno.
    const p1 = await perdidasRepo.crear({
      alumnoId: alumno.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil A',
      fechaEstimada: null,
      zonasPosibles: ['Biblioteca'],
    });
    const p2 = await perdidasRepo.crear({
      alumnoId: alumno.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil B',
      fechaEstimada: null,
      zonasPosibles: ['Biblioteca'],
    });

    // Un único hallazgo en custodia.
    const hallazgo = await hallazgosRepo.crear({
      conserjeId: conserje.id,
      categoria: 'Electrónica',
      descripcionPublica: 'Portátil encontrado',
      notaPrivada: 'secreto',
      zonaEncuentro: 'Biblioteca',
      fechaEncuentro: '2026-12-02',
    });

    // Dos reclamaciones pendientes sobre el mismo hallazgo.
    const r1 = await reclamacionesRepo.crear({
      perdidaId: p1.id,
      hallazgoId: hallazgo.id,
      alumnoId: alumno.id,
      respuestaVerificacion: 'X',
    });
    const r2 = await reclamacionesRepo.crear({
      perdidaId: p2.id,
      hallazgoId: hallazgo.id,
      alumnoId: alumno.id,
      respuestaVerificacion: 'X',
    });

    // Dos aprobaciones simultáneas.
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/reclamaciones/${r1.id}/aprobar`)
        .set('Authorization', `Bearer ${tokenConserje}`)
        .then((r) => r),
      request(app)
        .post(`/api/reclamaciones/${r2.id}/aprobar`)
        .set('Authorization', `Bearer ${tokenConserje}`)
        .then((r) => r),
    ]);

    const estados = [res1.status, res2.status].sort((a, b) => a - b);
    expect(estados).toEqual([200, 409]);

    // El hallazgo queda RESERVADO (solo una aprobación efectiva).
    const hallazgoFinal = await hallazgosRepo.findById(hallazgo.id);
    expect(hallazgoFinal?.estado).toBe('RESERVADO');

    // Una reclamación APROBADA y la otra RECHAZADA.
    const finalR1 = await reclamacionesRepo.findById(r1.id);
    const finalR2 = await reclamacionesRepo.findById(r2.id);
    const estadosReclamos = [finalR1?.estado, finalR2?.estado].sort();
    expect(estadosReclamos).toEqual(['APROBADA', 'RECHAZADA']);
  });
});
