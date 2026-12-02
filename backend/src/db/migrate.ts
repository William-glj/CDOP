import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { pool } from './pool.js';

const directorioActual = path.dirname(fileURLToPath(import.meta.url));
// backend/src/db -> raíz del repositorio/database/migrations
const directorioMigraciones = path.resolve(
  directorioActual,
  '../../../database/migrations',
);

async function asegurarTablaMigraciones(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      nombre      TEXT PRIMARY KEY,
      aplicada_en TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function migracionesAplicadas(): Promise<Set<string>> {
  const { rows } = await pool.query<{ nombre: string }>(
    'SELECT nombre FROM schema_migrations',
  );
  return new Set(rows.map((fila) => fila.nombre));
}

/** Detecta si la base ya fue inicializada (p. ej. por docker-entrypoint-initdb.d). */
async function tablasYaInicializadas(): Promise<boolean> {
  const { rows } = await pool.query<{ existe: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'usuarios'
     ) AS existe`,
  );
  return rows[0].existe;
}

/**
 * Aplica las migraciones SQL pendientes en orden alfabético, registrándolas en
 * `schema_migrations`. Devuelve la lista de archivos aplicados en esta ejecución.
 */
export async function migrar(): Promise<string[]> {
  await asegurarTablaMigraciones();

  const archivos = (await readdir(directorioMigraciones))
    .filter((archivo) => archivo.endsWith('.sql'))
    .sort();

  const aplicadas = await migracionesAplicadas();

  // Si la base ya fue inicializada fuera del runner (docker-entrypoint-initdb.d),
  // registramos los archivos existentes como aplicados para no duplicarlos.
  if (aplicadas.size === 0 && (await tablasYaInicializadas())) {
    for (const archivo of archivos) {
      await pool.query(
        'INSERT INTO schema_migrations (nombre) VALUES ($1) ON CONFLICT (nombre) DO NOTHING',
        [archivo],
      );
    }
    return [];
  }

  const pendientes = archivos.filter((archivo) => !aplicadas.has(archivo));
  const aplicados: string[] = [];

  for (const archivo of pendientes) {
    const sql = await readFile(path.join(directorioMigraciones, archivo), 'utf8');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (nombre) VALUES ($1)', [
        archivo,
      ]);
      await client.query('COMMIT');
      aplicados.push(archivo);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  return aplicados;
}

async function main(): Promise<void> {
  try {
    const aplicados = await migrar();
    if (aplicados.length === 0) {
      console.log('Sin migraciones pendientes.');
    } else {
      console.log(`Migraciones aplicadas: ${aplicados.join(', ')}`);
    }
  } catch (error) {
    console.error('Error al aplicar migraciones:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

const ejecutadoDirectamente =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (ejecutadoDirectamente) {
  void main();
}
