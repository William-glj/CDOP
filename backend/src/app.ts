import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authRouter } from './auth/auth.routes.js';
import { coincidenciasRouter } from './coincidencias/coincidencias.routes.js';
import { config } from './config.js';
import { entidadesRouter } from './entidades/entidades.routes.js';
import { hallazgosRouter } from './hallazgos/hallazgos.routes.js';
import { manejadorErrores } from './http/errores.js';
import { perdidasRouter } from './perdidas/perdidas.routes.js';
import { reclamacionesRouter } from './reclamaciones/reclamaciones.routes.js';
import { usuariosRouter } from './usuarios/usuarios.routes.js';
import { zonasRouter } from './zonas/zonas.routes.js';

export const app = express();

// En producción (Render) hay un proxy delante: confiamos en el primer salto para
// que `req.ip` sea la IP real del usuario (la usa el límite de intentos de login).
app.set('trust proxy', 1);

// Cabeceras de seguridad: nosniff, anti-clickjacking, HSTS, sin `X-Powered-By`...
// La API solo devuelve JSON, así que su política de contenido es la más estricta.
app.use(
  helmet({
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(cors(config.corsOrigins.length > 0 ? { origin: config.corsOrigins } : {}));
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
