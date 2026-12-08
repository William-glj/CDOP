// Fábricas de entidades ficticias para los tests unitarios (sin base de datos).
import type {
  HallazgoEntity,
  PerdidaEntity,
  ReclamacionEntity,
  UsuarioEntity,
} from '../../src/types/entities.js';

export function usuario(overrides: Partial<UsuarioEntity> = {}): UsuarioEntity {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    nombre: 'Alumno Test',
    email: 'alumno@test.com',
    password_hash: 'hash',
    google_id: null,
    rol: 'ALUMNO',
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function perdida(overrides: Partial<PerdidaEntity> = {}): PerdidaEntity {
  return {
    id: '10000000-0000-0000-0000-000000000001',
    alumno_id: '00000000-0000-0000-0000-000000000001',
    categoria: 'Electrónica',
    descripcion: 'Portátil negro',
    fecha_estimada: new Date('2026-12-01T00:00:00Z'),
    zonas_posibles: ['Biblioteca'],
    imagen: null,
    estado: 'ABIERTA',
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}

export function hallazgo(overrides: Partial<HallazgoEntity> = {}): HallazgoEntity {
  return {
    id: '20000000-0000-0000-0000-000000000001',
    conserje_id: '00000000-0000-0000-0000-000000000002',
    categoria: 'Electrónica',
    descripcion_publica: 'Portátil negro encontrado',
    nota_privada: 'Pegatina roja en la tapa',
    zona_encuentro: 'Biblioteca',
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
    perdida_id: '10000000-0000-0000-0000-000000000001',
    hallazgo_id: '20000000-0000-0000-0000-000000000001',
    alumno_id: '00000000-0000-0000-0000-000000000001',
    respuesta_verificacion: 'Pegatina roja en la tapa',
    estado: 'PENDIENTE',
    fecha_aprobacion: null,
    fecha_entrega: null,
    creado_en: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  };
}
