// Tipos de entidad: reflejo tipado de las tablas de la base de datos.

export type Rol = 'ALUMNO' | 'CONSERJERIA';

export type EstadoPerdida = 'ABIERTA' | 'RESUELTA' | 'CERRADA';

export type EstadoHallazgo = 'EN_CUSTODIA' | 'RESERVADO' | 'ENTREGADO';

export type EstadoReclamacion = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface UsuarioEntity {
  id: string;
  nombre: string;
  email: string;
  password_hash: string | null;
  google_id: string | null;
  rol: Rol;
  creado_en: Date;
}

export interface PerdidaEntity {
  id: string;
  alumno_id: string;
  categoria: string;
  descripcion: string;
  fecha_estimada: Date | null;
  zonas_posibles: string[];
  /** Data URL o ruta de una foto de ejemplo; null si no tiene foto. */
  imagen: string | null;
  estado: EstadoPerdida;
  creado_en: Date;
}

export interface HallazgoEntity {
  id: string;
  conserje_id: string;
  categoria: string;
  descripcion_publica: string;
  nota_privada: string;
  zona_encuentro: string;
  fecha_encuentro: Date;
  /** Data URL o ruta de una foto de ejemplo; null si no tiene foto. */
  imagen: string | null;
  estado: EstadoHallazgo;
  creado_en: Date;
}

export interface ReclamacionEntity {
  id: string;
  perdida_id: string;
  hallazgo_id: string;
  alumno_id: string;
  respuesta_verificacion: string;
  estado: EstadoReclamacion;
  fecha_aprobacion: Date | null;
  fecha_entrega: Date | null;
  creado_en: Date;
}
