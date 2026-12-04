import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import * as hallazgosRepo from '../../src/hallazgos/hallazgos.repository.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import * as reclamacionesRepo from '../../src/reclamaciones/reclamaciones.repository.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, crearEntidadConZona, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

let entidadId: string;
let zonaId: string;

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  const ctx = await crearEntidadConZona();
  entidadId = ctx.entidadId;
  zonaId = ctx.zonaId;
});

afterAll(async () => {
  await cerrarPool();
});

describe('Concurrencia en aprobación de reclamaciones', () => {
  it('dos aprobaciones simultáneas sobre el mismo hallazgo: una gana y la otra se rechaza', async () => {
    // Dos clientes distintos compiten por el mismo hallazgo.
    const cliente1 = await crearUsuario('CLIENTE');
    const cliente2 = await crearUsuario('CLIENTE');
    const gestor = await crearUsuario('GESTOR', entidadId);
    const tokenGestor = tokenPara(gestor.id, 'GESTOR', entidadId);

    // Una pérdida por cliente.
    const p1 = await perdidasRepo.crear({
      entidadId,
      zonaId,
      usuarioId: cliente1.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil A',
      fechaEstimada: null,
    });
    const p2 = await perdidasRepo.crear({
      entidadId,
      zonaId,
      usuarioId: cliente2.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil B',
      fechaEstimada: null,
    });

    // Un único hallazgo en custodia.
    const hallazgo = await hallazgosRepo.crear({
      entidadId,
      zonaId,
      gestorId: gestor.id,
      categoria: 'Electrónica',
      descripcionPublica: 'Portátil encontrado',
      notaPrivada: 'secreto',
      fechaEncuentro: '2026-12-02',
    });

    // Dos reclamaciones pendientes sobre el mismo hallazgo (una por cliente).
    const r1 = await reclamacionesRepo.crear({
      entidadId,
      perdidaId: p1.id,
      hallazgoId: hallazgo.id,
      usuarioId: cliente1.id,
      respuestaVerificacion: 'X',
    });
    const r2 = await reclamacionesRepo.crear({
      entidadId,
      perdidaId: p2.id,
      hallazgoId: hallazgo.id,
      usuarioId: cliente2.id,
      respuestaVerificacion: 'X',
    });

    // Dos aprobaciones simultáneas.
    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/reclamaciones/${r1.id}/aprobar`)
        .set('Authorization', `Bearer ${tokenGestor}`)
        .then((r) => r),
      request(app)
        .post(`/api/reclamaciones/${r2.id}/aprobar`)
        .set('Authorization', `Bearer ${tokenGestor}`)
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
