import { Router } from 'express';
import { autenticar, requireRole, requireTenantAccess } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as coincidenciasService from './coincidencias.service.js';

export const coincidenciasRouter = Router();

coincidenciasRouter.use(autenticar);

coincidenciasRouter.get(
  '/perdidas/:perdidaId',
  requireRole('CLIENTE'),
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
  requireRole('GESTOR', 'SUPERADMIN'),
  requireTenantAccess(),
  async (req, res) => {
    const auth = req.auth!;
    const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
    const coincidencias = await coincidenciasService.coincidenciasParaHallazgo(
      param(req, 'hallazgoId'),
      entidadId,
    );
    res.json(coincidencias);
  },
);
