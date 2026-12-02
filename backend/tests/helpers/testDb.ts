import { Client } from 'pg';
import { migrar } from '../../src/db/migrate.js';
import { pool } from '../../src/db/pool.js';

interface DatosBase {
  nombre: string;
  urlMantenimiento: string;
}

function datosBase(): DatosBase {
  const url = new URL(
    process.env.DATABASE_URL ??
      'postgres://postgres:postgres@localhost:5432/conserjeria_test',
  );
  const nombre = url.pathname.replace(/^\//, '');
  url.pathname = '/postgres';
  return { nombre, urlMantenimiento: url.toString() };
}

/** Crea la base de datos de test si aún no existe (conectando a `postgres`). */
async function crearBaseSiNoExiste(): Promise<void> {
  const { nombre, urlMantenimiento } = datosBase();
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(nombre)) {
    throw new Error(`Nombre de base de datos no válido: ${nombre}`);
  }

  const cliente = new Client({ connectionString: urlMantenimiento });
  await cliente.connect();
  try {
    const { rows } = await cliente.query<{ existe: boolean }>(
      'SELECT 1 AS existe FROM pg_database WHERE datname = $1',
      [nombre],
    );
    if (rows.length === 0) {
      await cliente.query(`CREATE DATABASE ${nombre}`);
    }
  } finally {
    await cliente.end();
  }
}

/** Prepara la base de test: la crea si falta y aplica las migraciones. */
export async function prepararBaseTest(): Promise<void> {
  await crearBaseSiNoExiste();
  await migrar();
}

/** Vacía todas las tablas manteniendo el esquema (para aislar cada test). */
export async function limpiarTablas(): Promise<void> {
  await pool.query(
    'TRUNCATE reclamaciones, perdidas, hallazgos, usuarios RESTART IDENTITY CASCADE',
  );
}

export async function cerrarPool(): Promise<void> {
  await pool.end();
}
