import { Router } from 'express';
import {
  googleLoginSchema,
  loginSchema,
  registroSchema,
} from '../dto/usuario.dto.js';
import * as authService from './auth.service.js';
import { limiteLogin } from './limiteLogin.js';

export const authRouter = Router();

authRouter.post('/registro', async (req, res) => {
  const input = registroSchema.parse(req.body);
  const resultado = await authService.registrar(input);
  res.status(201).json(resultado);
});

authRouter.post('/login', limiteLogin, async (req, res) => {
  const input = loginSchema.parse(req.body);
  const resultado = await authService.login(input);
  res.json(resultado);
});

authRouter.post('/google', async (req, res) => {
  const input = googleLoginSchema.parse(req.body);
  const resultado = await authService.loginConGoogle(input.idToken);
  res.json(resultado);
});
