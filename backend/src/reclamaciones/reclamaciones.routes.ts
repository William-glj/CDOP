import { Router } from 'express';
import { crearReclamacionSchema } from '../dto/reclamacion.dto.js';
import { autenticar, requireRole } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as reclamacionesService from './reclamaciones.service.js';

export const reclamacionesRouter = Router();

reclamacionesRouter.use(autenticar);

reclamacionesRouter.post('/', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const input = crearReclamacionSchema.parse(req.body);
  const reclamacion = await reclamacionesService.crearReclamacion(auth.usuarioId, input);
  res.status(201).json(reclamacion);
});

reclamacionesRouter.get('/mis', requireRole('ALUMNO'), async (req, res) => {
  const auth = req.auth!;
  const reclamaciones = await reclamacionesService.listarMisReclamaciones(auth.usuarioId);
  res.json(reclamaciones);
});

reclamacionesRouter.get('/', requireRole('CONSERJERIA'), async (_req, res) => {
  const reclamaciones = await reclamacionesService.listarTodas();
  res.json(reclamaciones);
});

reclamacionesRouter.get('/:id', requireRole('CONSERJERIA'), async (req, res) => {
  const detalle = await reclamacionesService.obtenerDetalle(param(req, 'id'));
  res.json(detalle);
});

reclamacionesRouter.post('/:id/aprobar', requireRole('CONSERJERIA'), async (req, res) => {
  const reclamacion = await reclamacionesService.aprobarReclamacion(param(req, 'id'));
  res.json(reclamacion);
});

reclamacionesRouter.post('/:id/rechazar', requireRole('CONSERJERIA'), async (req, res) => {
  const reclamacion = await reclamacionesService.rechazarReclamacion(param(req, 'id'));
  res.json(reclamacion);
});

reclamacionesRouter.post('/:id/entregar', requireRole('CONSERJERIA'), async (req, res) => {
  const reclamacion = await reclamacionesService.confirmarEntrega(param(req, 'id'));
  res.json(reclamacion);
});
