import { Router } from 'express';
import { autenticar, requireRole, requireTenantAccess } from '../auth/auth.middleware.js';
import {
  actualizarZonaSchema,
  crearZonaSchema,
} from '../dto/zona.dto.js';
import { BadRequestError } from '../http/errores.js';
import { param } from '../http/request.js';
import * as zonasService from './zonas.service.js';

export const zonasRouter = Router();

zonasRouter.use(autenticar);

zonasRouter.get(
  '/',
  requireRole('SUPERADMIN', 'GESTOR', 'CLIENTE'),
  requireTenantAccess(),
  async (req, res) => {
    const auth = req.auth!;
    if (auth.rol === 'SUPERADMIN') {
      const entidadId = req.query.entidad_id;
      if (typeof entidadId !== 'string' || entidadId.length === 0) {
        throw new BadRequestError('Indica el parámetro entidad_id');
      }
      res.json(await zonasService.listarZonas(entidadId));
      return;
    }
    if (auth.rol === 'CLIENTE') {
      res.json(await zonasService.listarZonasActivas(auth.entidadId!));
      return;
    }
    res.json(await zonasService.listarZonas(auth.entidadId!));
  },
);

zonasRouter.post(
  '/',
  requireRole('SUPERADMIN', 'GESTOR'),
  requireTenantAccess(),
  async (req, res) => {
    const auth = req.auth!;
    const input = crearZonaSchema.parse(req.body);
    const zona = await zonasService.crearZona(input, auth);
    res.status(201).json(zona);
  },
);

zonasRouter.patch('/:id', requireRole('SUPERADMIN', 'GESTOR'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const input = actualizarZonaSchema.parse(req.body);
  const zona = await zonasService.actualizarZona(param(req, 'id'), input, auth);
  res.json(zona);
});

zonasRouter.post('/:id/desactivar', requireRole('SUPERADMIN', 'GESTOR'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const zona = await zonasService.desactivarZona(param(req, 'id'), auth);
  res.json(zona);
});

zonasRouter.post('/:id/activar', requireRole('SUPERADMIN', 'GESTOR'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const zona = await zonasService.activarZona(param(req, 'id'), auth);
  res.json(zona);
});
