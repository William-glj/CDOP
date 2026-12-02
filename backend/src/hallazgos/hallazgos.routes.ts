import { Router } from 'express';
import { crearHallazgoSchema } from '../dto/hallazgo.dto.js';
import { autenticar, requireRole } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as hallazgosService from './hallazgos.service.js';

export const hallazgosRouter = Router();

hallazgosRouter.use(autenticar);

hallazgosRouter.post('/', requireRole('CONSERJERIA'), async (req, res) => {
  const auth = req.auth!;
  const input = crearHallazgoSchema.parse(req.body);
  const hallazgo = await hallazgosService.registrarHallazgo(auth.usuarioId, input);
  res.status(201).json(hallazgo);
});

// Vista pública (alumno): sin nota_privada.
hallazgosRouter.get('/', requireRole('ALUMNO'), async (_req, res) => {
  const hallazgos = await hallazgosService.listarHallazgosPublicos();
  res.json(hallazgos);
});

// Vista administrativa (conserjería): incluye nota_privada.
hallazgosRouter.get('/admin', requireRole('CONSERJERIA'), async (_req, res) => {
  const hallazgos = await hallazgosService.listarHallazgosAdmin();
  res.json(hallazgos);
});

hallazgosRouter.get('/admin/:id', requireRole('CONSERJERIA'), async (req, res) => {
  const hallazgo = await hallazgosService.obtenerHallazgoAdmin(param(req, 'id'));
  res.json(hallazgo);
});

hallazgosRouter.get('/:id', requireRole('ALUMNO'), async (req, res) => {
  const hallazgo = await hallazgosService.obtenerHallazgoPublico(param(req, 'id'));
  res.json(hallazgo);
});
