// Tipos que reflejan los DTOs que devuelve la API (backend/src/dto).
// Las fechas llegan serializadas como cadenas ISO.

export type Rol = 'SUPERADMIN' | 'GESTOR' | 'CLIENTE';

export type EstadoPerdida = 'ABIERTA' | 'RESUELTA' | 'CERRADA';
export type EstadoHallazgo = 'EN_CUSTODIA' | 'RESERVADO' | 'ENTREGADO';
export type EstadoReclamacion = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
export type Estado = EstadoPerdida | EstadoHallazgo | EstadoReclamacion;

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  entidad_id: string | null;
  creado_en: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface EntidadPublica {
  id: string;
  nombre: string;
  tipo: string;
  slug: string;
}

/** Código de invitación de una entidad (`XXXX-XXXX`). */
export interface Invitacion {
  codigo: string;
}

export interface Entidad extends EntidadPublica {
  activa: boolean;
  creado_en: string;
}

export interface Zona {
  id: string;
  entidad_id: string;
  nombre: string;
  descripcion: string | null;
  activa: boolean;
  creado_en: string;
}

export interface Perdida {
  id: string;
  entidad_id: string;
  zona_id: string | null;
  usuario_id: string;
  categoria: string;
  descripcion: string;
  fecha_estimada: string | null;
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
  estado: EstadoPerdida;
  creado_en: string;
}

/** Vista pública de un hallazgo: NUNCA incluye `nota_privada`. */
export interface HallazgoPublico {
  id: string;
  entidad_id: string;
  zona_id: string | null;
  gestor_id: string;
  categoria: string;
  descripcion_publica: string;
  fecha_encuentro: string;
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
  estado: EstadoHallazgo;
  creado_en: string;
}

/** Vista de gestor/superadmin: incluye la nota privada de verificación. */
export interface HallazgoAdmin extends HallazgoPublico {
  nota_privada: string;
}

export interface Reclamacion {
  id: string;
  entidad_id: string;
  perdida_id: string | null;
  hallazgo_id: string;
  usuario_id: string;
  respuesta_verificacion: string;
  estado: EstadoReclamacion;
  fecha_aprobacion: string | null;
  fecha_entrega: string | null;
  creado_en: string;
}

/** Reclamación propia con la vista pública del objeto y el nombre de su entidad. */
export interface MiReclamacion extends Reclamacion {
  hallazgo: HallazgoPublico | null;
  entidad_nombre: string;
}

/** Identificación mínima del usuario reclamante. */
export interface Reclamante {
  id: string;
  nombre: string;
}

export interface ReclamacionDetalle {
  reclamacion: Reclamacion;
  perdida: Perdida | null;
  hallazgo: HallazgoAdmin;
  reclamante: Reclamante | null;
  puntuacionCompatibilidad: number;
}

export interface Coincidencia {
  hallazgo: HallazgoPublico;
  puntuacion: number;
}

export interface CoincidenciaPerdida {
  perdida: Perdida;
  puntuacion: number;
  /** Nombre del cliente que reportó la pérdida. */
  usuarioNombre: string;
}

// --- Payloads de entrada ---

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegistroInput {
  nombre: string;
  email: string;
  password: string;
}

export interface PerdidaInput {
  categoria: string;
  descripcion: string;
  fecha_estimada?: string;
  zona_id?: string;
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
}

export interface HallazgoInput {
  categoria: string;
  descripcion_publica: string;
  nota_privada: string;
  zona_id: string;
  fecha_encuentro: string;
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
}

export interface ReclamacionInput {
  hallazgo_id: string;
  perdida_id?: string;
  respuesta_verificacion: string;
}

export interface EntidadInput {
  nombre: string;
  tipo: string;
  slug: string;
}

export interface ZonaInput {
  nombre: string;
  descripcion?: string;
}
