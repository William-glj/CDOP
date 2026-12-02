import { Pool } from 'pg';
import type { PoolClient } from 'pg';
import { config } from '../config.js';

export const pool = new Pool({ connectionString: config.databaseUrl });

/**
 * Cliente de base de datos: permite pasar tanto el pool global como un cliente
 * transaccional (`PoolClient`) a las consultas de los repositorios.
 */
export type DbClient = Pool | PoolClient;

/**
 * Ejecuta una función dentro de una transacción (BEGIN / COMMIT / ROLLBACK).
 * Si la función lanza, se hace ROLLBACK y se libera el cliente.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const resultado = await fn(client);
    await client.query('COMMIT');
    return resultado;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
