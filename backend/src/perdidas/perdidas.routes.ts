import { Router } from 'express';
import { crearPerdidaSchema } from '../dto/perdida.dto.js';
import { autenticar, requireRole } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as perdidasService from './perdidas.service.js';

export const perdidasRouter = Router();

perdidasRouter.use(autenticar);

perdidasRouter.post('/', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const input = crearPerdidaSchema.parse(req.body);
  const perdida = await perdidasService.crearPerdida(auth.usuarioId, input);
  res.status(201).json(perdida);
});

perdidasRouter.get('/', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const perdidas = await perdidasService.listarMisPerdidas(auth.usuarioId);
  res.json(perdidas);
});

perdidasRouter.get('/:id', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const perdida = await perdidasService.obtenerPerdida(auth.usuarioId, param(req, 'id'));
  res.json(perdida);
});

perdidasRouter.patch('/:id', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const input = crearPerdidaSchema.parse(req.body);
  const perdida = await perdidasService.editarPerdida(auth.usuarioId, param(req, 'id'), input);
  res.json(perdida);
});

perdidasRouter.post('/:id/cerrar', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const perdida = await perdidasService.cerrarPerdida(auth.usuarioId, param(req, 'id'));
  res.json(perdida);
});
