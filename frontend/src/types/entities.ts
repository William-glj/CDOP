// Tipos que reflejan los DTOs que devuelve la API (backend/src/dto).
// Las fechas llegan serializadas como cadenas ISO.

export type Rol = 'ALUMNO' | 'CONSERJERIA';

export type EstadoPerdida = 'ABIERTA' | 'RESUELTA' | 'CERRADA';
export type EstadoHallazgo = 'EN_CUSTODIA' | 'RESERVADO' | 'ENTREGADO';
export type EstadoReclamacion = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
export type Estado = EstadoPerdida | EstadoHallazgo | EstadoReclamacion;

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: Rol;
  creado_en: string;
}

export interface AuthResponse {
  token: string;
  usuario: Usuario;
}

export interface Perdida {
  id: string;
  alumno_id: string;
  categoria: string;
  descripcion: string;
  fecha_estimada: string | null;
  zonas_posibles: string[];
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
  estado: EstadoPerdida;
  creado_en: string;
}

/** Vista pública de un hallazgo: NUNCA incluye `nota_privada`. */
export interface HallazgoPublico {
  id: string;
  conserje_id: string;
  categoria: string;
  descripcion_publica: string;
  zona_encuentro: string;
  fecha_encuentro: string;
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
  estado: EstadoHallazgo;
  creado_en: string;
}

/** Vista de conserjería: incluye la nota privada de verificación. */
export interface HallazgoAdmin extends HallazgoPublico {
  nota_privada: string;
}

export interface Reclamacion {
  id: string;
  perdida_id: string;
  hallazgo_id: string;
  alumno_id: string;
  respuesta_verificacion: string;
  estado: EstadoReclamacion;
  fecha_aprobacion: string | null;
  fecha_entrega: string | null;
  creado_en: string;
}

export interface ReclamacionDetalle {
  reclamacion: Reclamacion;
  perdida: Perdida;
  hallazgo: HallazgoAdmin;
}

export interface Coincidencia {
  hallazgo: HallazgoPublico;
  puntuacion: number;
}

export interface CoincidenciaPerdida {
  perdida: Perdida;
  puntuacion: number;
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
  zonas_posibles: string[];
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
}

export interface HallazgoInput {
  categoria: string;
  descripcion_publica: string;
  nota_privada: string;
  zona_encuentro: string;
  fecha_encuentro: string;
  /** Foto del objeto: data URL o ruta de una foto de ejemplo (/ejemplos/...). */
  imagen?: string | null;
}

export interface ReclamacionInput {
  perdida_id: string;
  hallazgo_id: string;
  respuesta_verificacion: string;
}
