import cors from 'cors';
import express from 'express';
import { authRouter } from './auth/auth.routes.js';
import { coincidenciasRouter } from './coincidencias/coincidencias.routes.js';
import { entidadesRouter } from './entidades/entidades.routes.js';
import { hallazgosRouter } from './hallazgos/hallazgos.routes.js';
import { manejadorErrores } from './http/errores.js';
import { perdidasRouter } from './perdidas/perdidas.routes.js';
import { reclamacionesRouter } from './reclamaciones/reclamaciones.routes.js';
import { usuariosRouter } from './usuarios/usuarios.routes.js';
import { zonasRouter } from './zonas/zonas.routes.js';

export const app = express();

app.use(cors());
// Límite ampliado para admitir la foto del objeto (data URL de hasta ~1,5 MB).
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ estado: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/entidades', entidadesRouter);
app.use('/api/zonas', zonasRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/perdidas', perdidasRouter);
app.use('/api/hallazgos', hallazgosRouter);
app.use('/api/coincidencias', coincidenciasRouter);
app.use('/api/reclamaciones', reclamacionesRouter);

app.use((_req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use(manejadorErrores);
