import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/perdidas/perdidas.repository.js');

import {
  cerrarPerdida,
  crearPerdida,
  editarPerdida,
  listarMisPerdidas,
  obtenerPerdida,
} from '../../src/perdidas/perdidas.service.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../src/http/errores.js';
import { perdida } from './fixtures.js';

const ALUMNO = '00000000-0000-0000-0000-000000000001';
const OTRO = '00000000-0000-0000-0000-000000000999';

const inputCrear = {
  categoria: 'Electrónica',
  descripcion: 'Portátil negro',
  fecha_estimada: '2026-12-01',
  zonas_posibles: ['Biblioteca'],
};

describe('perdidas.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('crearPerdida', () => {
    it('crea una pérdida para el alumno', async () => {
      const creada = perdida();
      vi.mocked(perdidasRepo.crear).mockResolvedValue(creada);

      const res = await crearPerdida(ALUMNO, inputCrear);

      expect(res.id).toBe(creada.id);
      expect(perdidasRepo.crear).toHaveBeenCalledWith(
        expect.objectContaining({ alumnoId: ALUMNO }),
      );
    });
  });

  describe('listarMisPerdidas', () => {
    it('devuelve las pérdidas del alumno', async () => {
      vi.mocked(perdidasRepo.listarPorAlumno).mockResolvedValue([perdida()]);

      const res = await listarMisPerdidas(ALUMNO);
      expect(res).toHaveLength(1);
      expect(perdidasRepo.listarPorAlumno).toHaveBeenCalledWith(ALUMNO);
    });
  });

  describe('obtenerPerdida', () => {
    it('devuelve la pérdida del propietario', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ alumno_id: ALUMNO }));
      const res = await obtenerPerdida(ALUMNO, 'p1');
      expect(res.alumno_id).toBe(ALUMNO);
    });

    it('rechaza leer una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ alumno_id: OTRO }));
      await expect(obtenerPerdida(ALUMNO, 'p1')).rejects.toThrow(ForbiddenError);
    });

    it('rechaza ID inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(obtenerPerdida(ALUMNO, 'p1')).rejects.toThrow(NotFoundError);
    });
  });

  describe('editarPerdida', () => {
    it('edita una pérdida abierta propia', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ alumno_id: ALUMNO }));
      const editada = perdida({ descripcion: 'Portátil gris' });
      vi.mocked(perdidasRepo.actualizar).mockResolvedValue(editada);

      const res = await editarPerdida(ALUMNO, 'p1', inputCrear);
      expect(res.descripcion).toBe('Portátil gris');
    });

    it('rechaza editar una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ alumno_id: OTRO }));
      await expect(editarPerdida(ALUMNO, 'p1', inputCrear)).rejects.toThrow(ForbiddenError);
    });

    it('rechaza editar una pérdida inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(editarPerdida(ALUMNO, 'p1', inputCrear)).rejects.toThrow(NotFoundError);
    });

    it('rechaza editar una pérdida cerrada o resuelta (BadRequestError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ alumno_id: ALUMNO, estado: 'RESUELTA' }),
      );
      await expect(editarPerdida(ALUMNO, 'p1', inputCrear)).rejects.toThrow(BadRequestError);
    });
  });

  describe('cerrarPerdida', () => {
    it('cierra una pérdida abierta propia', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ alumno_id: ALUMNO }));
      vi.mocked(perdidasRepo.actualizarEstado).mockResolvedValue(
        perdida({ alumno_id: ALUMNO, estado: 'CERRADA' }),
      );

      const res = await cerrarPerdida(ALUMNO, 'p1');
      expect(res.estado).toBe('CERRADA');
      expect(perdidasRepo.actualizarEstado).toHaveBeenCalledWith('p1', 'CERRADA');
    });

    it('rechaza cerrar una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ alumno_id: OTRO }));
      await expect(cerrarPerdida(ALUMNO, 'p1')).rejects.toThrow(ForbiddenError);
    });

    it('rechaza cerrar una pérdida inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(cerrarPerdida(ALUMNO, 'p1')).rejects.toThrow(NotFoundError);
    });

    it('rechaza cerrar una pérdida ya cerrada (BadRequestError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ alumno_id: ALUMNO, estado: 'CERRADA' }),
      );
      await expect(cerrarPerdida(ALUMNO, 'p1')).rejects.toThrow(BadRequestError);
    });

    it('rechaza cerrar una pérdida resuelta (BadRequestError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ alumno_id: ALUMNO, estado: 'RESUELTA' }),
      );
      await expect(cerrarPerdida(ALUMNO, 'p1')).rejects.toThrow(BadRequestError);
    });
  });
});
