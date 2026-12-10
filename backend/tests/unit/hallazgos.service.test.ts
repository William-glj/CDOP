import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/hallazgos/hallazgos.repository.js');

import { aHallazgoPublico } from '../../src/dto/hallazgo.dto.js';
import {
  eliminarHallazgo,
  listarHallazgosAdmin,
  listarHallazgosPublicos,
  obtenerHallazgoAdmin,
  obtenerHallazgoPublico,
  registrarHallazgo,
} from '../../src/hallazgos/hallazgos.service.js';
import * as hallazgosRepo from '../../src/hallazgos/hallazgos.repository.js';
import { NotFoundError } from '../../src/http/errores.js';
import { ENTIDAD, GESTOR, hallazgo } from './fixtures.js';

const inputCrear = {
  categoria: 'Electrónica',
  descripcion_publica: 'Portátil negro encontrado',
  nota_privada: 'Pegatina roja en la tapa',
  zona_id: 'b0000000-0000-0000-0000-000000000001',
  fecha_encuentro: '2026-12-02',
};

describe('hallazgos.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('aHallazgoPublico (sanitizador)', () => {
    it('elimina nota_privada y conserva el resto de campos', () => {
      const original = hallazgo();
      const publico = aHallazgoPublico(original);

      expect(publico).not.toHaveProperty('nota_privada');
      expect(publico.id).toBe(original.id);
      expect(publico.categoria).toBe(original.categoria);
      expect(publico.descripcion_publica).toBe(original.descripcion_publica);
      expect(publico.estado).toBe(original.estado);
    });
  });

  describe('registrarHallazgo', () => {
    it('registra un hallazgo con nota_privada para el gestor', async () => {
      const creado = hallazgo();
      vi.mocked(hallazgosRepo.crear).mockResolvedValue(creado);

      const res = await registrarHallazgo(GESTOR, ENTIDAD, inputCrear);

      expect(res.nota_privada).toBe('Pegatina roja en la tapa');
      expect(hallazgosRepo.crear).toHaveBeenCalledWith(
        expect.objectContaining({ entidadId: ENTIDAD, gestorId: GESTOR }),
      );
    });
  });

  describe('listarHallazgosPublicos', () => {
    it('devuelve los hallazgos de la entidad sin nota_privada', async () => {
      vi.mocked(hallazgosRepo.listarPorEntidad).mockResolvedValue([hallazgo()]);

      const res = await listarHallazgosPublicos(ENTIDAD);

      expect(res).toHaveLength(1);
      expect(res[0]).not.toHaveProperty('nota_privada');
      expect(hallazgosRepo.listarPorEntidad).toHaveBeenCalledWith(ENTIDAD);
    });
  });

  describe('listarHallazgosAdmin', () => {
    it('devuelve los hallazgos de la entidad incluyendo nota_privada', async () => {
      vi.mocked(hallazgosRepo.listarPorEntidad).mockResolvedValue([hallazgo()]);

      const res = await listarHallazgosAdmin(ENTIDAD);

      expect(res[0].nota_privada).toBe('Pegatina roja en la tapa');
    });

    it('lista todos los hallazgos cuando no hay entidad (superadmin)', async () => {
      vi.mocked(hallazgosRepo.listar).mockResolvedValue([hallazgo()]);

      const res = await listarHallazgosAdmin(null);
      expect(res).toHaveLength(1);
    });
  });

  describe('obtenerHallazgoPublico', () => {
    it('devuelve el hallazgo sanitizado', async () => {
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());

      const res = await obtenerHallazgoPublico('h1', ENTIDAD);
      expect(res).not.toHaveProperty('nota_privada');
    });

    it('rechaza un hallazgo inexistente (NotFoundError)', async () => {
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(null);
      await expect(obtenerHallazgoPublico('h1', ENTIDAD)).rejects.toThrow(NotFoundError);
    });
  });

  describe('obtenerHallazgoAdmin', () => {
    it('devuelve el hallazgo con nota_privada', async () => {
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(hallazgo());

      const res = await obtenerHallazgoAdmin('h1', ENTIDAD);
      expect(res.nota_privada).toBe('Pegatina roja en la tapa');
    });

    it('rechaza un hallazgo inexistente (NotFoundError)', async () => {
      vi.mocked(hallazgosRepo.findById).mockResolvedValue(null);
      await expect(obtenerHallazgoAdmin('h1', ENTIDAD)).rejects.toThrow(NotFoundError);
    });
  });

  describe('eliminarHallazgo', () => {
    it('elimina un hallazgo existente', async () => {
      vi.mocked(hallazgosRepo.eliminar).mockResolvedValue(true);

      await expect(eliminarHallazgo('h1')).resolves.toBeUndefined();
      expect(hallazgosRepo.eliminar).toHaveBeenCalledWith('h1');
    });

    it('rechaza un hallazgo inexistente (NotFoundError)', async () => {
      vi.mocked(hallazgosRepo.eliminar).mockResolvedValue(false);
      await expect(eliminarHallazgo('h1')).rejects.toThrow(NotFoundError);
    });
  });
});
