import { Client } from 'pg';
import { pool } from '../../src/db/pool.js';
import { migrar } from '../../src/db/migrate.js';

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
    'TRUNCATE reclamaciones, perdidas, hallazgos, zonas, usuarios_entidades, usuarios, entidades RESTART IDENTITY CASCADE',
  );
}

export async function cerrarPool(): Promise<void> {
  await pool.end();
}

let contadorEntidad = 0;

/** Crea una entidad con una zona y devuelve sus ids (para tests de API/integración). */
export async function crearEntidadConZona(): Promise<{
  entidadId: string;
  zonaId: string;
}> {
  contadorEntidad += 1;
  const sufijo = `${contadorEntidad}-${Math.random().toString(36).slice(2, 7)}`;
  const entidad = await pool.query<{ id: string }>(
    `INSERT INTO entidades (nombre, tipo, slug)
     VALUES ($1, 'Instituto', $2) RETURNING id`,
    [`Instituto Test ${sufijo}`, `instituto-test-${sufijo}`],
  );
  const entidadId = entidad.rows[0].id;
  const zona = await pool.query<{ id: string }>(
    `INSERT INTO zonas (entidad_id, nombre) VALUES ($1, 'Biblioteca') RETURNING id`,
    [entidadId],
  );
  return { entidadId, zonaId: zona.rows[0].id };
}
