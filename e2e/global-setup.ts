// Prepara la base de datos para los E2E: aplica el esquema si falta y carga el
// seed de demo (idempotente: usa ON CONFLICT DO NOTHING). Así existen siempre las
// cuentas de demo (superadmin, gestor y cliente), que no se pueden crear desde la app.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const directorioMigraciones = path.join(raiz, 'database/migrations');

export default async function globalSetup(): Promise<void> {
  const cliente = new pg.Client({
    connectionString: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/conserjeria',
  });
  try {
    await cliente.connect();
  } catch (error) {
    throw new Error(
      `No se pudo conectar a PostgreSQL. ¿Has ejecutado "npm run db:up" en la raíz? (${String(error)})`,
    );
  }

  try {
    // Aplica las migraciones pendientes (misma lógica que backend/src/db/migrate.ts).
    await cliente.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         nombre      TEXT PRIMARY KEY,
         aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
       )`,
    );
    const { rows: aplicadasRows } = await cliente.query<{ nombre: string }>(
      'SELECT nombre FROM schema_migrations',
    );
    const aplicadas = new Set(aplicadasRows.map((fila) => fila.nombre));

    const archivos = (await readdir(directorioMigraciones))
      .filter((archivo) => archivo.endsWith('.sql'))
      .sort();

    const { rows } = await cliente.query<{ existe: boolean }>(
      "SELECT to_regclass('public.usuarios') IS NOT NULL AS existe",
    );
    const yaInicializada = rows[0]?.existe ?? false;

    if (aplicadas.size === 0 && yaInicializada) {
      // La base fue creada por docker-entrypoint-initdb.d (aplica todos los .sql):
      // registramos los archivos como aplicados para no duplicarlos.
      for (const archivo of archivos) {
        await cliente.query(
          'INSERT INTO schema_migrations (nombre) VALUES ($1) ON CONFLICT (nombre) DO NOTHING',
          [archivo],
        );
      }
    } else {
      for (const archivo of archivos) {
        if (aplicadas.has(archivo)) continue;
        await cliente.query(await readFile(path.join(directorioMigraciones, archivo), 'utf8'));
        await cliente.query(
          'INSERT INTO schema_migrations (nombre) VALUES ($1) ON CONFLICT (nombre) DO NOTHING',
          [archivo],
        );
      }
    }

    await cliente.query(await readFile(path.join(raiz, 'database/seeds/demo.sql'), 'utf8'));
  } finally {
    await cliente.end();
  }
}
