// Servidor Node + Express para producción: sirve el build de Vite (dist/)
// y devuelve index.html en cualquier ruta para que funcione el router de la SPA.
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const directorio = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(directorio, 'dist');
const puerto = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');

app.get('/health', (_req, res) => {
  res.json({ estado: 'ok' });
});

// Los ficheros de /assets llevan hash en el nombre: se pueden cachear mucho tiempo.
app.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y' }));
app.use(express.static(dist, { index: false }));

// Fallback de la SPA: cualquier ruta sin extensión devuelve index.html.
app.get('/{*ruta}', (req, res) => {
  if (path.extname(req.path)) {
    res.status(404).end();
    return;
  }
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(dist, 'index.html'));
});

app.listen(puerto, () => {
  console.log(`Frontend servido en http://localhost:${puerto}`);
});
