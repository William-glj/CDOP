// Tipos de entidad: reflejo tipado de las tablas de la base de datos.

export type Rol = 'SUPERADMIN' | 'GESTOR' | 'CLIENTE';

export type EstadoPerdida = 'ABIERTA' | 'RESUELTA' | 'CERRADA';

export type EstadoHallazgo = 'EN_CUSTODIA' | 'RESERVADO' | 'ENTREGADO';

export type EstadoReclamacion = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface EntidadEntity {
  id: string;
  nombre: string;
  tipo: string;
  slug: string;
  activa: boolean;
  creado_en: Date;
}

/** Relación N:M entre un cliente y las entidades a las que tiene acceso. */
export interface UsuarioEntidadEntity {
  usuario_id: string;
  entidad_id: string;
  creado_en: Date;
}

export interface ZonaEntity {
  id: string;
  entidad_id: string;
  nombre: string;
  descripcion: string | null;
  activa: boolean;
  creado_en: Date;
}

export interface UsuarioEntity {
  id: string;
  nombre: string;
  email: string;
  password_hash: string | null;
  google_id: string | null;
  rol: Rol;
  entidad_id: string | null;
  creado_en: Date;
}

export interface PerdidaEntity {
  id: string;
  entidad_id: string;
  zona_id: string | null;
  usuario_id: string;
  categoria: string;
  descripcion: string;
  fecha_estimada: Date | null;
  /** Foto opcional (data URL o ruta de ejemplo /ejemplos/...). */
  imagen: string | null;
  estado: EstadoPerdida;
  creado_en: Date;
}

export interface HallazgoEntity {
  id: string;
  entidad_id: string;
  zona_id: string | null;
  gestor_id: string;
  categoria: string;
  descripcion_publica: string;
  nota_privada: string;
  fecha_encuentro: Date;
  /** Foto opcional (data URL o ruta de ejemplo /ejemplos/...). */
  imagen: string | null;
  estado: EstadoHallazgo;
  creado_en: Date;
}

export interface ReclamacionEntity {
  id: string;
  entidad_id: string;
  perdida_id: string | null;
  hallazgo_id: string;
  usuario_id: string;
  respuesta_verificacion: string;
  estado: EstadoReclamacion;
  fecha_aprobacion: Date | null;
  fecha_entrega: Date | null;
  creado_en: Date;
}
