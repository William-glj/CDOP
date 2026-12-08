// Prepara la base de datos para los E2E: aplica el esquema si falta y carga el
// seed de demo (idempotente: usa ON CONFLICT DO NOTHING). Así existe siempre la
// cuenta de conserjería, que no se puede crear desde la app.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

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
    const { rows } = await cliente.query<{ existe: boolean }>(
      "SELECT to_regclass('public.usuarios') IS NOT NULL AS existe",
    );
    if (!rows[0]?.existe) {
      await cliente.query(await readFile(path.join(raiz, 'database/migrations/001_initial_schema.sql'), 'utf8'));
    }
    // Migraciones posteriores: son idempotentes, así que se aplican siempre.
    await cliente.query(await readFile(path.join(raiz, 'database/migrations/002_imagenes.sql'), 'utf8'));
    await cliente.query(await readFile(path.join(raiz, 'database/seeds/demo.sql'), 'utf8'));
  } finally {
    await cliente.end();
  }
}
