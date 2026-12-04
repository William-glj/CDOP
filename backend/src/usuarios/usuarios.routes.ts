import { Router } from 'express';
import { autenticar, requireRole } from '../auth/auth.middleware.js';
import * as usuariosService from './usuarios.service.js';

export const usuariosRouter = Router();

usuariosRouter.use(autenticar);

usuariosRouter.get('/', requireRole('SUPERADMIN'), async (_req, res) => {
  const usuarios = await usuariosService.listarUsuarios();
  res.json(usuarios);
});
