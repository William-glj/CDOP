import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as usuariosRepo from '../../src/auth/usuarios.repository.js';
import { pool, withTransaction } from '../../src/db/pool.js';
import * as hallazgosRepo from '../../src/hallazgos/hallazgos.repository.js';
import * as perdidasRepo from '../../src/perdidas/perdidas.repository.js';
import * as reclamacionesRepo from '../../src/reclamaciones/reclamaciones.repository.js';
import type { Rol } from '../../src/types/entities.js';
import { cerrarPool, crearEntidadConZona, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
});

afterAll(async () => {
  await cerrarPool();
});

async function crearUsuario(rol: Rol, email: string, entidadId: string | null = null) {
  return usuariosRepo.crear({
    nombre: `Usuario ${rol}`,
    email,
    passwordHash: 'hash',
    googleId: null,
    rol,
    entidadId,
  });
}

async function expectarCodigoError(
  fn: () => Promise<unknown>,
  codigo: string,
): Promise<void> {
  try {
    await fn();
    throw new Error('Se esperaba un error de base de datos');
  } catch (error) {
    const err = error as { code?: string };
    expect(err.code).toBe(codigo);
  }
}

describe('CRUD real de repositorios (PostgreSQL)', () => {
  it('usuarios: crear, leer por email/id y vincular google_id', async () => {
    const creado = await crearUsuario('CLIENTE', 'cliente@test.com');
    expect(creado.id).toBeDefined();
    expect(creado.rol).toBe('CLIENTE');

    const porEmail = await usuariosRepo.findByEmail('cliente@test.com');
    expect(porEmail?.id).toBe(creado.id);

    const porId = await usuariosRepo.findById(creado.id);
    expect(porId?.email).toBe('cliente@test.com');

    const vinculado = await usuariosRepo.vincularGoogleId(creado.id, 'g-123');
    expect(vinculado?.google_id).toBe('g-123');
    expect(await usuariosRepo.findByGoogleId('g-123')).not.toBeNull();
  });

  it('perdidas: CRUD completo (crear, leer, listar, editar, cambiar estado)', async () => {
    const { entidadId, zonaId } = await crearEntidadConZona();
    const cliente = await crearUsuario('CLIENTE', 'cliente-perdida@test.com');

    const creada = await perdidasRepo.crear({
      entidadId,
      zonaId,
      usuarioId: cliente.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil',
      fechaEstimada: null,
    });
    expect(creada.estado).toBe('ABIERTA');

    const leida = await perdidasRepo.findById(creada.id);
    expect(leida?.id).toBe(creada.id);

    const listadas = await perdidasRepo.listarPorUsuario(cliente.id);
    expect(listadas).toHaveLength(1);

    const editada = await perdidasRepo.actualizar(creada.id, {
      categoria: 'Accesorios',
      descripcion: 'Auriculares',
      fechaEstimada: '2026-12-01',
      zonaId,
    });
    expect(editada?.categoria).toBe('Accesorios');

    const cerrada = await perdidasRepo.actualizarEstado(creada.id, 'CERRADA');
    expect(cerrada?.estado).toBe('CERRADA');
  });

  it('hallazgos: CRUD completo (crear, leer, listar, cambiar estado)', async () => {
    const { entidadId, zonaId } = await crearEntidadConZona();
    const gestor = await crearUsuario('GESTOR', 'gestor-h@test.com', entidadId);

    const creado = await hallazgosRepo.crear({
      entidadId,
      zonaId,
      gestorId: gestor.id,
      categoria: 'Electrónica',
      descripcionPublica: 'Portátil negro',
      notaPrivada: 'secreto',
      fechaEncuentro: '2026-12-02',
    });
    expect(creado.nota_privada).toBe('secreto');

    const leido = await hallazgosRepo.findById(creado.id);
    expect(leido?.id).toBe(creado.id);

    const listados = await hallazgosRepo.listarPorEntidad(entidadId);
    expect(listados).toHaveLength(1);

    const reservado = await hallazgosRepo.actualizarEstado(creado.id, 'RESERVADO');
    expect(reservado?.estado).toBe('RESERVADO');
  });

  it('reclamaciones: CRUD completo (crear, leer, listar, aprobar)', async () => {
    const { entidadId, zonaId } = await crearEntidadConZona();
    const cliente = await crearUsuario('CLIENTE', 'cliente-rec@test.com');
    const gestor = await crearUsuario('GESTOR', 'gestor-rec@test.com', entidadId);
    const perdida = await perdidasRepo.crear({
      entidadId,
      zonaId,
      usuarioId: cliente.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil',
      fechaEstimada: null,
    });
    const hallazgo = await hallazgosRepo.crear({
      entidadId,
      zonaId,
      gestorId: gestor.id,
      categoria: 'Electrónica',
      descripcionPublica: 'Portátil negro',
      notaPrivada: 'secreto',
      fechaEncuentro: '2026-12-02',
    });

    const creada = await reclamacionesRepo.crear({
      entidadId,
      perdidaId: perdida.id,
      hallazgoId: hallazgo.id,
      usuarioId: cliente.id,
      respuestaVerificacion: 'X',
    });
    expect(creada.estado).toBe('PENDIENTE');

    const leida = await reclamacionesRepo.findById(creada.id);
    expect(leida?.id).toBe(creada.id);

    const porCliente = await reclamacionesRepo.listarPorUsuario(cliente.id);
    expect(porCliente).toHaveLength(1);

    const aprobada = await reclamacionesRepo.marcarAprobada(creada.id, pool);
    expect(aprobada?.estado).toBe('APROBADA');
    expect(aprobada?.fecha_aprobacion).not.toBeNull();
  });
});

describe('Fallos controlados en base de datos', () => {
  it('viola unicidad de email (23505)', async () => {
    await crearUsuario('CLIENTE', 'dup@test.com');

    await expectarCodigoError(
      () => crearUsuario('CLIENTE', 'dup@test.com'),
      '23505',
    );
  });

  it('viola unicidad del par usuario_id + hallazgo_id (23505)', async () => {
    const { entidadId, zonaId } = await crearEntidadConZona();
    const cliente = await crearUsuario('CLIENTE', 'cliente-dup@test.com');
    const gestor = await crearUsuario('GESTOR', 'gestor-dup@test.com', entidadId);
    const perdida = await perdidasRepo.crear({
      entidadId,
      zonaId,
      usuarioId: cliente.id,
      categoria: 'Electrónica',
      descripcion: 'Portátil',
      fechaEstimada: null,
    });
    const hallazgo = await hallazgosRepo.crear({
      entidadId,
      zonaId,
      gestorId: gestor.id,
      categoria: 'Electrónica',
      descripcionPublica: 'Portátil negro',
      notaPrivada: 'secreto',
      fechaEncuentro: '2026-12-02',
    });

    const datos = {
      entidadId,
      perdidaId: perdida.id,
      hallazgoId: hallazgo.id,
      usuarioId: cliente.id,
      respuestaVerificacion: 'X',
    };
    await reclamacionesRepo.crear(datos);

    await expectarCodigoError(() => reclamacionesRepo.crear(datos), '23505');
  });

  it('viola clave foránea con usuario_id inexistente (23503)', async () => {
    const { entidadId, zonaId } = await crearEntidadConZona();
    await expectarCodigoError(
      () =>
        perdidasRepo.crear({
          entidadId,
          zonaId,
          usuarioId: '00000000-0000-0000-0000-00000000dead',
          categoria: 'X',
          descripcion: 'X',
          fechaEstimada: null,
        }),
      '23503',
    );
  });

  it('viola clave foránea con hallazgo_id inexistente (23503)', async () => {
    const { entidadId, zonaId } = await crearEntidadConZona();
    const cliente = await crearUsuario('CLIENTE', 'cliente-fk@test.com');
    const perdida = await perdidasRepo.crear({
      entidadId,
      zonaId,
      usuarioId: cliente.id,
      categoria: 'X',
      descripcion: 'X',
      fechaEstimada: null,
    });

    await expectarCodigoError(
      () =>
        reclamacionesRepo.crear({
          entidadId,
          perdidaId: perdida.id,
          hallazgoId: '00000000-0000-0000-0000-00000000dead',
          usuarioId: cliente.id,
          respuestaVerificacion: 'X',
        }),
      '23503',
    );
  });

  it('viola restricción CHECK de credencial obligatoria (23514)', async () => {
    await expectarCodigoError(
      () =>
        pool.query(
          `INSERT INTO usuarios (nombre, email, password_hash, google_id, rol)
           VALUES ('X', 'check@test.com', NULL, NULL, 'CLIENTE')`,
        ),
      '23514',
    );
  });

  it('viola restricción CHECK de gestor sin entidad (23514)', async () => {
    await expectarCodigoError(
      () =>
        pool.query(
          `INSERT INTO usuarios (nombre, email, password_hash, rol, entidad_id)
           VALUES ('X', 'gestor-sin@test.com', 'hash', 'GESTOR', NULL)`,
        ),
      '23514',
    );
  });

  it('withTransaction hace ROLLBACK si la función falla', async () => {
    await expect(
      withTransaction(async (client) => {
        await client.query(
          `INSERT INTO usuarios (id, nombre, email, password_hash, rol)
           VALUES ('00000000-0000-0000-0000-00000000abcd', 'X', 'rollback@test.com', 'hash', 'CLIENTE')`,
        );
        throw new Error('fallo provocado');
      }),
    ).rejects.toThrow('fallo provocado');

    const { rows } = await pool.query<{ existe: boolean }>(
      'SELECT 1 AS existe FROM usuarios WHERE email = $1',
      ['rollback@test.com'],
    );
    expect(rows).toHaveLength(0);
  });
});
