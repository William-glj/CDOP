import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/db/pool.js', () => ({
  pool: {},
  withTransaction: vi.fn(
    async (fn: (client: unknown) => Promise<unknown>): Promise<unknown> => fn({}),
  ),
}));
vi.mock('../../src/reclamaciones/reclamaciones.repository.js');
vi.mock('../../src/perdidas/perdidas.repository.js');
vi.mock('../../src/hallazgos/hallazgos.repository.js');
vi.mock('../../src/auth/usuarios.repository.js');

import {
  aprobarReclamacion,
  confirmarEntrega,
  crearReclamacion,
  eliminarReclamacion,
  obtenerDetalle,
  rechazarReclamacion,
} from '../../src/reclamaciones/reclamaciones.service.js';
import * as reclamacionesRepo from '../../src/reclamaciones/reclamaciones.repository.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import * as hallazgosRepo from '../../src/hallazgos/hallazgos.repository.js';
import * as usuariosRepo from '../../src/auth/usuarios.repository.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../src/http/errores.js';
import { ENTIDAD, USUARIO, hallazgo, perdida, reclamacion, usuario } from './fixtures.js';

const CLIENTE = '00000000-0000-0000-0000-000000000001';
const OTRO = '00000000-0000-0000-0000-000000000999';

const inputCrear = {
  perdida_id: 'p1',
  hallazgo_id: 'h1',
  respuesta_verificacion: 'Pegatina roja en la tapa',
};

describe('reclamaciones.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('crearReclamacion', () => {
    it('crea una reclamación válida', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE }),
      );
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());
      vi.mocked(reclamacionesRepo.existe).mockResolvedValue(false);
      const creada = reclamacion();
      vi.mocked(reclamacionesRepo.crear).mockResolvedValue(creada);

      const res = await crearReclamacion(CLIENTE, ENTIDAD, inputCrear);
      expect(res.estado).toBe('PENDIENTE');
    });

    it('rechaza reclamar una pérdida ajena (ForbiddenError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: OTRO }),
      );
      await expect(crearReclamacion(CLIENTE, ENTIDAD, inputCrear)).rejects.toThrow(ForbiddenError);
    });

    it('rechaza pérdida inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(null);
      await expect(crearReclamacion(CLIENTE, ENTIDAD, inputCrear)).rejects.toThrow(NotFoundError);
    });

    it('rechaza hallazgo inexistente (NotFoundError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE }),
      );
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(null);
      await expect(crearReclamacion(CLIENTE, ENTIDAD, inputCrear)).rejects.toThrow(NotFoundError);
    });

    it('rechaza un hallazgo ya reservado o entregado (ConflictError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE }),
      );
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(
        hallazgo({ estado: 'RESERVADO' }),
      );
      await expect(crearReclamacion(CLIENTE, ENTIDAD, inputCrear)).rejects.toThrow(ConflictError);
    });

    it('rechaza duplicado sobre el mismo hallazgo (ConflictError)', async () => {
      vi.mocked(perdidasRepo.findById).mockResolvedValue(
        perdida({ usuario_id: CLIENTE }),
      );
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());
      vi.mocked(reclamacionesRepo.existe).mockResolvedValue(true);
      await expect(crearReclamacion(CLIENTE, ENTIDAD, inputCrear)).rejects.toThrow(ConflictError);
    });
  });

  describe('aprobarReclamacion', () => {
    it('aprueba una reclamación pendiente y reserva el hallazgo', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(reclamacion());
      vi.mocked(hallazgosRepo.findByIdForUpdate).mockResolvedValue(hallazgo());
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(reclamacion());
      vi.mocked(hallazgosRepo.actualizarEstado).mockResolvedValue(
        hallazgo({ estado: 'RESERVADO' }),
      );
      vi.mocked(reclamacionesRepo.marcarAprobada).mockResolvedValue(
        reclamacion({ estado: 'APROBADA', fecha_aprobacion: new Date() }),
      );
      vi.mocked(reclamacionesRepo.rechazarPendientesDeHallazgo).mockResolvedValue([]);

      const res = await aprobarReclamacion('r1', ENTIDAD);

      expect(res.estado).toBe('APROBADA');
      expect(hallazgosRepo.actualizarEstado).toHaveBeenCalledWith(
        hallazgo().id,
        'RESERVADO',
        expect.anything(),
      );
      expect(reclamacionesRepo.rechazarPendientesDeHallazgo).toHaveBeenCalled();
    });

    it('rechaza aprobar un hallazgo ya reservado (ConflictError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(reclamacion());
      vi.mocked(hallazgosRepo.findByIdForUpdate).mockResolvedValue(
        hallazgo({ estado: 'RESERVADO' }),
      );
      await expect(aprobarReclamacion('r1', ENTIDAD)).rejects.toThrow(ConflictError);
    });

    it('rechaza aprobar una reclamación ya aprobada/rechazada (ConflictError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(reclamacion());
      vi.mocked(hallazgosRepo.findByIdForUpdate).mockResolvedValue(hallazgo());
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(
        reclamacion({ estado: 'APROBADA' }),
      );
      await expect(aprobarReclamacion('r1', ENTIDAD)).rejects.toThrow(ConflictError);
    });

    it('rechaza aprobar una reclamación de otra entidad (ForbiddenError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(
        reclamacion({ entidad_id: 'otra-entidad' }),
      );
      await expect(aprobarReclamacion('r1', ENTIDAD)).rejects.toThrow(ForbiddenError);
    });

    it('rechaza aprobar una reclamación inexistente (NotFoundError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(null);
      await expect(aprobarReclamacion('r1', ENTIDAD)).rejects.toThrow(NotFoundError);
    });
  });

  describe('rechazarReclamacion', () => {
    it('rechaza una reclamación pendiente', async () => {
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(reclamacion());
      vi.mocked(reclamacionesRepo.marcarRechazada).mockResolvedValue(
        reclamacion({ estado: 'RECHAZADA' }),
      );

      const res = await rechazarReclamacion('r1', ENTIDAD);
      expect(res.estado).toBe('RECHAZADA');
    });

    it('rechaza rechazar una reclamación no pendiente (ConflictError)', async () => {
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(
        reclamacion({ estado: 'APROBADA' }),
      );
      await expect(rechazarReclamacion('r1', ENTIDAD)).rejects.toThrow(ConflictError);
    });

    it('rechaza reclamación inexistente (NotFoundError)', async () => {
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(null);
      await expect(rechazarReclamacion('r1', ENTIDAD)).rejects.toThrow(NotFoundError);
    });
  });

  describe('confirmarEntrega', () => {
    it('confirma la entrega de una reclamación aprobada', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(
        reclamacion({ estado: 'APROBADA' }),
      );
      vi.mocked(hallazgosRepo.findByIdForUpdate).mockResolvedValue(
        hallazgo({ estado: 'RESERVADO' }),
      );
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(
        reclamacion({ estado: 'APROBADA' }),
      );
      vi.mocked(hallazgosRepo.actualizarEstado).mockResolvedValue(
        hallazgo({ estado: 'ENTREGADO' }),
      );
      vi.mocked(perdidasRepo.actualizarEstado).mockResolvedValue(
        perdida({ estado: 'RESUELTA' }),
      );
      vi.mocked(reclamacionesRepo.confirmarEntrega).mockResolvedValue(
        reclamacion({ estado: 'APROBADA', fecha_entrega: new Date() }),
      );

      const res = await confirmarEntrega('r1', ENTIDAD);

      expect(res.fecha_entrega).not.toBeNull();
      expect(hallazgosRepo.actualizarEstado).toHaveBeenCalledWith(
        hallazgo().id,
        'ENTREGADO',
        expect.anything(),
      );
      expect(perdidasRepo.actualizarEstado).toHaveBeenCalledWith(
        perdida().id,
        'RESUELTA',
        expect.anything(),
      );
    });

    it('rechaza confirmar entrega sin aprobación previa (BadRequestError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(reclamacion());
      vi.mocked(hallazgosRepo.findByIdForUpdate).mockResolvedValue(hallazgo());
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(reclamacion());
      await expect(confirmarEntrega('r1', ENTIDAD)).rejects.toThrow(BadRequestError);
    });

    it('rechaza confirmar una entrega ya realizada (ConflictError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(
        reclamacion({ estado: 'APROBADA', fecha_entrega: new Date() }),
      );
      vi.mocked(hallazgosRepo.findByIdForUpdate).mockResolvedValue(hallazgo());
      vi.mocked(reclamacionesRepo.findByIdForUpdate).mockResolvedValue(
        reclamacion({ estado: 'APROBADA', fecha_entrega: new Date() }),
      );
      await expect(confirmarEntrega('r1', ENTIDAD)).rejects.toThrow(ConflictError);
    });

    it('rechaza confirmar entrega de reclamación inexistente (NotFoundError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(null);
      await expect(confirmarEntrega('r1', ENTIDAD)).rejects.toThrow(NotFoundError);
    });
  });

  describe('obtenerDetalle', () => {
    it('incluye el reclamante y la puntuación de compatibilidad', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(reclamacion());
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());
      vi.mocked(perdidasRepo.findById).mockResolvedValue(perdida());
      vi.mocked(usuariosRepo.findById).mockResolvedValue(usuario({ nombre: 'Cliente Test' }));

      const res = await obtenerDetalle('r1', ENTIDAD);

      expect(res.reclamante).toEqual({ id: USUARIO, nombre: 'Cliente Test' });
      expect(res.puntuacionCompatibilidad).toBeGreaterThan(0);
    });

    it('devuelve reclamante null y 0 puntos cuando no hay pérdida asociada', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(
        reclamacion({ perdida_id: null }),
      );
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());
      vi.mocked(usuariosRepo.findById).mockResolvedValue(null);

      const res = await obtenerDetalle('r1', ENTIDAD);

      expect(res.reclamante).toBeNull();
      expect(res.puntuacionCompatibilidad).toBe(0);
    });

    it('rechaza una reclamación de otra entidad (ForbiddenError)', async () => {
      vi.mocked(reclamacionesRepo.findById).mockResolvedValue(
        reclamacion({ entidad_id: 'otra-entidad' }),
      );
      await expect(obtenerDetalle('r1', ENTIDAD)).rejects.toThrow(ForbiddenError);
    });
  });

  describe('eliminarReclamacion', () => {
    it('elimina una reclamación existente', async () => {
      vi.mocked(reclamacionesRepo.eliminar).mockResolvedValue(true);

      await expect(eliminarReclamacion('r1')).resolves.toBeUndefined();
      expect(reclamacionesRepo.eliminar).toHaveBeenCalledWith('r1');
    });

    it('rechaza una reclamación inexistente (NotFoundError)', async () => {
      vi.mocked(reclamacionesRepo.eliminar).mockResolvedValue(false);
      await expect(eliminarReclamacion('r1')).rejects.toThrow(NotFoundError);
    });
  });
});
