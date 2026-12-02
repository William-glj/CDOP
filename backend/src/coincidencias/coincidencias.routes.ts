import { Router } from 'express';
import { autenticar, requireRole } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as coincidenciasService from './coincidencias.service.js';

export const coincidenciasRouter = Router();

coincidenciasRouter.use(autenticar);

coincidenciasRouter.get(
  '/perdidas/:perdidaId',
  requireRole('ALUMNO'),
  async (req, res) => {
    const auth = req.auth!;
    const coincidencias = await coincidenciasService.coincidenciasParaPerdida(
      auth.usuarioId,
      param(req, 'perdidaId'),
    );
    res.json(coincidencias);
  },
);

coincidenciasRouter.get(
  '/hallazgos/:hallazgoId',
  requireRole('CONSERJERIA'),
  async (req, res) => {
    const coincidencias = await coincidenciasService.coincidenciasParaHallazgo(
      param(req, 'hallazgoId'),
    );
    res.json(coincidencias);
  },
);
