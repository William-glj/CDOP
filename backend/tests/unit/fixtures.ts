// Fábricas de entidades ficticias para los tests unitarios (sin base de datos).
import type {
  EntidadEntity,
  HallazgoEntity,
  PerdidaEntity,
  ReclamacionEntity,
  UsuarioEntity,
  ZonaEntity,
} from '../../src/types/entities.js';

export const ENTIDAD = 'a0000000-0000-4000-8000-000000000001';
export const ZONA = 'b0000000-0000-4000-8000-000000000001';
export const USUARIO = '00000000-0000-0000-0000-000000000001';
export const GESTOR = '00000000-0000-0000-0000-000000000002';

export function entidad(overrides: Partial<EntidadEntity> = {}): EntidadEntity {
  return {
    id: ENTIDAD,
    nombre: 'Instituto Test',
    tipo: 'Instituto',
    slug: 'instituto-test',
    activa: true,
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function zona(overrides: Partial<ZonaEntity> = {}): ZonaEntity {
  return {
    id: ZONA,
    entidad_id: ENTIDAD,
    nombre: 'Biblioteca',
    descripcion: null,
    activa: true,
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function usuario(overrides: Partial<UsuarioEntity> = {}): UsuarioEntity {
  return {
    id: USUARIO,
    nombre: 'Cliente Test',
    email: 'cliente@test.com',
    password_hash: 'hash',
    google_id: null,
    rol: 'CLIENTE',
    entidad_id: null,
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function perdida(overrides: Partial<PerdidaEntity> = {}): PerdidaEntity {
  return {
    id: '10000000-0000-0000-0000-000000000001',
    entidad_id: ENTIDAD,
    zona_id: ZONA,
    usuario_id: USUARIO,
    categoria: 'Electrónica',
    descripcion: 'Portátil negro',
    fecha_estimada: new Date('2026-12-01T00:00:00Z'),
    imagen: null,
    estado: 'ABIERTA',
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function hallazgo(overrides: Partial<HallazgoEntity> = {}): HallazgoEntity {
  return {
    id: '20000000-0000-0000-0000-000000000001',
    entidad_id: ENTIDAD,
    zona_id: ZONA,
    gestor_id: GESTOR,
    categoria: 'Electrónica',
    descripcion_publica: 'Portátil negro encontrado',
    nota_privada: 'Pegatina roja en la tapa',
    fecha_encuentro: new Date('2026-12-02T00:00:00Z'),
    imagen: null,
    estado: 'EN_CUSTODIA',
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function reclamacion(
  overrides: Partial<ReclamacionEntity> = {},
): ReclamacionEntity {
  return {
    id: '30000000-0000-0000-0000-000000000001',
    entidad_id: ENTIDAD,
    perdida_id: '10000000-0000-0000-0000-000000000001',
    hallazgo_id: '20000000-0000-0000-0000-000000000001',
    usuario_id: USUARIO,
    respuesta_verificacion: 'Pegatina roja en la tapa',
    estado: 'PENDIENTE',
    fecha_aprobacion: null,
    fecha_entrega: null,
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}
