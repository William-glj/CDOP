import { Router } from 'express';
import { z } from 'zod';
import {
  actualizarEntidadSchema,
  crearEntidadSchema,
} from '../dto/entidad.dto.js';
import { autenticar, requireRole, requireTenantAccess } from '../auth/auth.middleware.js';
import { param } from '../http/request.js';
import * as entidadesService from './entidades.service.js';

const asignarUsuarioSchema = z.object({ usuario_id: z.string().uuid() });

export const entidadesRouter = Router();

entidadesRouter.use(autenticar);

// Selector de entidades para el cliente (solo las que tiene asignadas).
entidadesRouter.get('/activas', requireRole('CLIENTE'), async (req, res) => {
  const entidades = await entidadesService.listarActivas(req.auth!.usuarioId);
  res.json(entidades);
});

// Entidad propia del gestor.
entidadesRouter.get('/mi', requireRole('GESTOR'), async (req, res) => {
  const auth = req.auth!;
  const entidad = await entidadesService.obtenerPropia(auth.entidadId!);
  res.json(entidad);
});

// Listado global (solo SUPERADMIN).
entidadesRouter.get('/', requireRole('SUPERADMIN'), async (_req, res) => {
  const entidades = await entidadesService.listarTodas();
  res.json(entidades);
});

entidadesRouter.post('/', requireRole('SUPERADMIN'), async (req, res) => {
  const input = crearEntidadSchema.parse(req.body);
  const entidad = await entidadesService.crearEntidad(input);
  res.status(201).json(entidad);
});

entidadesRouter.get('/:id', requireRole('SUPERADMIN', 'GESTOR'), async (req, res) => {
  const auth = req.auth!;
  const entidad = await entidadesService.obtenerEntidad(param(req, 'id'), auth);
  res.json(entidad);
});

entidadesRouter.patch('/:id', requireRole('SUPERADMIN', 'GESTOR'), requireTenantAccess(), async (req, res) => {
  const auth = req.auth!;
  const input = actualizarEntidadSchema.parse(req.body);
  const entidad = await entidadesService.actualizarEntidad(param(req, 'id'), input, auth);
  res.json(entidad);
});

entidadesRouter.post('/:id/suspender', requireRole('SUPERADMIN'), async (req, res) => {
  const entidad = await entidadesService.suspenderEntidad(param(req, 'id'));
  res.json(entidad);
});

entidadesRouter.post('/:id/reactivar', requireRole('SUPERADMIN'), async (req, res) => {
  const entidad = await entidadesService.reactivarEntidad(param(req, 'id'));
  res.json(entidad);
});

entidadesRouter.get('/:id/gestores', requireRole('SUPERADMIN'), async (req, res) => {
  const gestores = await entidadesService.listarGestores(param(req, 'id'));
  res.json(gestores);
});

entidadesRouter.post('/:id/gestores', requireRole('SUPERADMIN'), async (req, res) => {
  const { usuario_id } = asignarUsuarioSchema.parse(req.body);
  const gestor = await entidadesService.asignarGestor(param(req, 'id'), usuario_id);
  res.status(201).json(gestor);
});

entidadesRouter.delete(
  '/:id/gestores/:usuarioId',
  requireRole('SUPERADMIN'),
  async (req, res) => {
    const gestor = await entidadesService.revocarGestor(
      param(req, 'id'),
      param(req, 'usuarioId'),
    );
    res.json(gestor);
  },
);

// Membresía de clientes (N:M): vincula/desvincula clientes a una entidad.
entidadesRouter.get('/:id/clientes', requireRole('SUPERADMIN'), async (req, res) => {
  const clientes = await entidadesService.listarClientes(param(req, 'id'));
  res.json(clientes);
});

entidadesRouter.post('/:id/clientes', requireRole('SUPERADMIN'), async (req, res) => {
  const { usuario_id } = asignarUsuarioSchema.parse(req.body);
  const cliente = await entidadesService.asignarCliente(param(req, 'id'), usuario_id);
  res.status(201).json(cliente);
});

entidadesRouter.delete(
  '/:id/clientes/:usuarioId',
  requireRole('SUPERADMIN'),
  async (req, res) => {
    await entidadesService.revocarCliente(param(req, 'id'), param(req, 'usuarioId'));
    res.status(204).end();
  },
);
