import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/perdidas/perdidas.repository.js');

import {
  cerrarPerdida,
  crearPerdida,
  editarPerdida,
  eliminarPerdida,
  listarMisPerdidas,
  obtenerPerdida,
} from '../../src/perdidas/perdidas.service.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import {
  BadRequestError,
  ForbiddenError,
  NotFoundError,
} from '../../src/http/errores.js';
import { ENTIDAD, perdida } from './fixtures.js';

const CLIENTE = '00000000-0000-0000-0000-000000000001';
const OTRO = '00000000-0000-0000-0000-000000000999';

const inputCrear = {
  categoria: 'Electrónica',
  descripcion: 'Portátil negro',
  fecha_estimada: '2026-12-01',
  zona_id: 'b0000000-0000-0000-0000-000000000001',
};

describe('perdidas.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('crearPerdida', () => {
    it('crea una pérdida para el cliente', async () => {
      const creada = perdida();
      vi.mocked(perdidasRepo.crear).mockResolvedValue(creada);

      const res = await crearPerdida(CLIENTE, ENTIDAD, inputCrear);

      expect(res.id).toBe(creada.id);
      expect(perdidasRepo.crear).toHaveBeenCalledWith(
        expect.objectContaining({ entidadId: ENTIDAD, usuarioId: CLIENTE }),
      );
    });
  });

  describe('listarMisPerdidas', () => {
    it('devuelve las pérdidas del cliente', async () => {
      vi.mocked(perdidasRepo.listarPorUsuario).mockResolvedValue([perdida()]);

      const res = await listarMisPerdidas(CLIENTE);
      expect(res).toHaveLength(1);
      expect(perdidasRepo.listarPorUsuario).toHaveBeenCalledWith(CLIENTE);
    });
  });

  describe('obtenerPerdida', () => {
    it('devuelve la pérdida del propietario', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ usuario_id: CLIENTE }));
      const res = await obtenerPerdida(CLIENTE, 'p1');
      expect(res.usuario_id).toBe(CLIENTE);
    });

    it('rechaza leer una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ usuario_id: OTRO }));
      await expect(obtenerPerdida(CLIENTE, 'p1')).rejects.toThrow(ForbiddenError);
    });

    it('rechaza ID inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(obtenerPerdida(CLIENTE, 'p1')).rejects.toThrow(NotFoundError);
    });
  });

  describe('editarPerdida', () => {
    it('edita una pérdida abierta propia', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ usuario_id: CLIENTE }));
      const editada = perdida({ descripcion: 'Portátil gris' });
      vi.mocked(perdidasRepo.actualizar).mockResolvedValue(editada);

      const res = await editarPerdida(CLIENTE, 'p1', inputCrear);
      expect(res.descripcion).toBe('Portátil gris');
    });

    it('rechaza editar una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ usuario_id: OTRO }));
      await expect(editarPerdida(CLIENTE, 'p1', inputCrear)).rejects.toThrow(ForbiddenError);
    });

    it('rechaza editar una pérdida inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(editarPerdida(CLIENTE, 'p1', inputCrear)).rejects.toThrow(NotFoundError);
    });

    it('rechaza editar una pérdida cerrada o resuelta (BadRequestError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE, estado: 'RESUELTA' }),
      );
      await expect(editarPerdida(CLIENTE, 'p1', inputCrear)).rejects.toThrow(BadRequestError);
    });
  });

  describe('cerrarPerdida', () => {
    it('cierra una pérdida abierta propia', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ usuario_id: CLIENTE }));
      vi.mocked(perdidasRepo.actualizarEstado).mockResolvedValue(
        perdida({ usuario_id: CLIENTE, estado: 'CERRADA' }),
      );

      const res = await cerrarPerdida(CLIENTE, 'p1');
      expect(res.estado).toBe('CERRADA');
      expect(perdidasRepo.actualizarEstado).toHaveBeenCalledWith('p1', 'CERRADA');
    });

    it('rechaza cerrar una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida({ usuario_id: OTRO }));
      await expect(cerrarPerdida(CLIENTE, 'p1')).rejects.toThrow(ForbiddenError);
    });

    it('rechaza cerrar una pérdida inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(cerrarPerdida(CLIENTE, 'p1')).rejects.toThrow(NotFoundError);
    });

    it('rechaza cerrar una pérdida ya cerrada (BadRequestError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE, estado: 'CERRADA' }),
      );
      await expect(cerrarPerdida(CLIENTE, 'p1')).rejects.toThrow(BadRequestError);
    });

    it('rechaza cerrar una pérdida resuelta (BadRequestError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE, estado: 'RESUELTA' }),
      );
      await expect(cerrarPerdida(CLIENTE, 'p1')).rejects.toThrow(BadRequestError);
    });
  });

  describe('eliminarPerdida', () => {
    it('elimina una pérdida existente', async () => {
      vi.mocked(perdidasRepo.eliminar).mockResolvedValue(true);

      await expect(eliminarPerdida('p1')).resolves.toBeUndefined();
      expect(perdidasRepo.eliminar).toHaveBeenCalledWith('p1');
    });

    it('rechaza una pérdida inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.eliminar).mockResolvedValue(false);
      await expect(eliminarPerdida('p1')).rejects.toThrow(NotFoundError);
    });
  });
});
