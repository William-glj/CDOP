import { Router } from 'express';
import { z } from 'zod';
import { crearPerdidaSchema } from '../dto/perdida.dto.js';
import { autenticar, requireRole, requireTenantAccess } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as perdidasService from './perdidas.service.js';

const estadoSchema = z.object({
  estado: z.enum(['ABIERTA', 'RESUELTA', 'CERRADA']),
});

export const perdidasRouter = Router();

perdidasRouter.use(autenticar);

perdidasRouter.post('/', requireRole('CLIENTE'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const input = crearPerdidaSchema.parse(req.body);
  const perdida = await perdidasService.crearPerdida(auth.usuarioId, auth.entidadId!, input);
  res.status(201).json(perdida);
});

// Vista global para SUPERADMIN (supervisión).
perdidasRouter.get('/admin', requireRole('SUPERADMIN'), async (_req, res) => {
  const perdidas = await perdidasService.listarTodas();
  res.json(perdidas);
});

perdidasRouter.get('/', requireRole('CLIENTE'), async (req, res) => {
  const auth = req.auth!;
  const perdidas = await perdidasService.listarMisPerdidas(auth.usuarioId);
  res.json(perdidas);
});

perdidasRouter.patch('/:id/estado', requireRole('SUPERADMIN'), async (req, res) => {
  const { estado } = estadoSchema.parse(req.body);
  const perdida = await perdidasService.actualizarEstadoAdmin(param(req, 'id'), estado);
  res.json(perdida);
});

perdidasRouter.delete('/:id', requireRole('SUPERADMIN'), async (req, res) => {
  await perdidasService.eliminarPerdida(param(req, 'id'));
  res.status(204).end();
});

perdidasRouter.get('/:id', requireRole('CLIENTE'), async (req, res) => {
  const auth = req.auth!;
  const perdida = await perdidasService.obtenerPerdida(auth.usuarioId, param(req, 'id'));
  res.json(perdida);
});

perdidasRouter.patch('/:id', requireRole('CLIENTE'), async (req, res) => {
  const auth = req.auth!;
  const input = crearPerdidaSchema.parse(req.body);
  const perdida = await perdidasService.editarPerdida(auth.usuarioId, param(req, 'id'), input);
  res.json(perdida);
});

perdidasRouter.post('/:id/cerrar', requireRole('CLIENTE'), async (req, res) => {
  const auth = req.auth!;
  const perdida = await perdidasService.cerrarPerdida(auth.usuarioId, param(req, 'id'));
  res.json(perdida);
});
