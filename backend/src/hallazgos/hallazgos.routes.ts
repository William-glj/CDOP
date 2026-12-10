import { Router } from 'express';
import { z } from 'zod';
import { crearHallazgoSchema } from '../dto/hallazgo.dto.js';
import { autenticar, requireRole, requireTenantAccess } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as hallazgosService from './hallazgos.service.js';

const estadoSchema = z.object({
  estado: z.enum(['EN_CUSTODIA', 'RESERVADO', 'ENTREGADO']),
});

export const hallazgosRouter = Router();

hallazgosRouter.use(autenticar);

hallazgosRouter.patch('/:id/estado', requireRole('SUPERADMIN'), async (req, res) => {
  const { estado } = estadoSchema.parse(req.body);
  const hallazgo = await hallazgosService.actualizarEstadoAdmin(param(req, 'id'), estado);
  res.json(hallazgo);
});

hallazgosRouter.delete('/:id', requireRole('SUPERADMIN'), async (req, res) => {
  await hallazgosService.eliminarHallazgo(param(req, 'id'));
  res.status(204).end();
});

hallazgosRouter.post('/', requireRole('GESTOR'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const input = crearHallazgoSchema.parse(req.body);
  const hallazgo = await hallazgosService.registrarHallazgo(auth.usuarioId, auth.entidadId!, input);
  res.status(201).json(hallazgo);
});

// Vista administrativa (gestor/superadmin): incluye nota_privada.
hallazgosRouter.get('/admin', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
  const hallazgos = await hallazgosService.listarHallazgosAdmin(entidadId);
  res.json(hallazgos);
});

hallazgosRouter.get('/admin/:id', requireRole('GESTOR', 'SUPERADMIN'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const entidadId = auth.rol === 'SUPERADMIN' ? null : auth.entidadId;
  const hallazgo = await hallazgosService.obtenerHallazgoAdmin(param(req, 'id'), entidadId);
  res.json(hallazgo);
});

// Vista pública (cliente): sin nota_privada, scoped a su entidad activa.
hallazgosRouter.get('/', requireRole('CLIENTE'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const hallazgos = await hallazgosService.listarHallazgosPublicos(auth.entidadId!);
  res.json(hallazgos);
});

hallazgosRouter.get('/:id', requireRole('CLIENTE'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const hallazgo = await hallazgosService.obtenerHallazgoPublico(param(req, 'id'), auth.entidadId!);
  res.json(hallazgo);
});
