import { Router } from 'express';
import { z } from 'zod';
import { crearReclamacionSchema } from '../dto/reclamacion.dto.js';
import { autenticar, requireRole, requireTenantAccess } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as reclamacionesService from './reclamaciones.service.js';

const estadoSchema = z.object({
  estado: z.enum(['PENDIENTE', 'APROBADA', 'RECHAZADA']),
});

export const reclamacionesRouter = Router();

reclamacionesRouter.use(autenticar);

reclamacionesRouter.patch('/:id/estado', requireRole('SUPERADMIN'), async (req, res) => {
  const { estado } = estadoSchema.parse(req.body);
  const reclamacion = await reclamacionesService.actualizarEstadoAdmin(param(req, 'id'), estado);
  res.json(reclamacion);
});

reclamacionesRouter.delete('/:id', requireRole('SUPERADMIN'), async (req, res) => {
  await reclamacionesService.eliminarReclamacion(param(req, 'id'));
  res.status(204).end();
});

reclamacionesRouter.post('/', requireRole('CLIENTE'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const input = crearReclamacionSchema.parse(req.body);
  const reclamacion = await reclamacionesService.crearReclamacion(
    auth.usuarioId,
    auth.entidadId!,
    input,
  );
  res.status(201).json(reclamacion);
});

reclamacionesRouter.get('/mis', requireRole('CLIENTE'), async (req, res) => {
  const auth = req.auth!;
  const reclamaciones = await reclamacionesService.listarMisReclamaciones(auth.usuarioId);
  res.json(reclamaciones);
});

reclamacionesRouter.get('/', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const reclamaciones =
    auth.rol === 'SUPERADMIN'
      ? await reclamacionesService.listarTodas()
      : await reclamacionesService.listarPorEntidad(auth.entidadId!);
  res.json(reclamaciones);
});

reclamacionesRouter.get('/:id', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
  const detalle = await reclamacionesService.obtenerDetalle(param(req, 'id'), entidadId);
  res.json(detalle);
});

reclamacionesRouter.post('/:id/aprobar', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
  const reclamacion = await reclamacionesService.aprobarReclamacion(param(req, 'id'), entidadId);
  res.json(reclamacion);
});

reclamacionesRouter.post('/:id/rechazar', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
  const reclamacion = await reclamacionesService.rechazarReclamacion(param(req, 'id'), entidadId);
  res.json(reclamacion);
});

reclamacionesRouter.post('/:id/entregar', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
  const reclamacion = await reclamacionesService.confirmarEntrega(param(req, 'id'), entidadId);
  res.json(reclamacion);
});
