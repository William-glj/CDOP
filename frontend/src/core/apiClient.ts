// Cliente HTTP sobre fetch: añade el token y la entidad activa, serializa JSON
// y normaliza los errores.
import type {
  AuthResponse,
  Coincidencia,
  CoincidenciaPerdida,
  EstadoHallazgo,
  EstadoPerdida,
  EstadoReclamacion,
  HallazgoAdmin,
  HallazgoInput,
  HallazgoPublico,
  LoginInput,
  MiReclamacion,
  Perdida,
  PerdidaInput,
  Reclamacion,
  ReclamacionDetalle,
  ReclamacionInput,
  RegistroInput,
} from '../types/entities';
import { limpiarEntidadActiva, obtenerEntidadActiva, obtenerSesion } from './state';

export interface DetalleError {
  campo: string;
  mensaje: string;
}

/** Código que envía el backend cuando la entidad está suspendida. */
export const ENTIDAD_SUSPENDIDA = 'ENTIDAD_SUSPENDIDA';

export class ApiError extends Error {
  readonly status: number;
  readonly detalle: DetalleError[];
  /** Código estable del backend para casos concretos (p. ej. `ENTIDAD_SUSPENDIDA`). */
  readonly codigo: string | null;

  constructor(status: number, mensaje: string, detalle: DetalleError[] = [], codigo: string | null = null) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.detalle = detalle;
    this.codigo = codigo;
  }
}

type Metodo = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const MENSAJES_POR_ESTADO: Record<number, string> = {
  400: 'Los datos enviados no son válidos',
  401: 'Necesitas iniciar sesión',
  403: 'No tienes permiso para realizar esta acción',
  404: 'No se ha encontrado el recurso',
  409: 'La operación entra en conflicto con el estado actual',
};

function quitarBarraFinal(url: string): string {
  return url.replace(/\/+$/, '');
}

const configuracion: { baseUrl: string; alNoAutorizado: (() => void) | null } = {
  baseUrl: quitarBarraFinal(import.meta.env.VITE_API_URL || 'http://localhost:4000'),
  alNoAutorizado: null,
};

export function configurarApi(opciones: {
  baseUrl?: string;
  alNoAutorizado?: (() => void) | null;
}): void {
  if (opciones.baseUrl !== undefined) configuracion.baseUrl = quitarBarraFinal(opciones.baseUrl);
  if (opciones.alNoAutorizado !== undefined) configuracion.alNoAutorizado = opciones.alNoAutorizado;
}

async function leerJson(respuesta: Response): Promise<unknown> {
  const texto = await respuesta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return null;
  }
}

function extraerError(datos: unknown, status: number): { mensaje: string; detalle: DetalleError[]; codigo: string | null } {
  let mensaje = MENSAJES_POR_ESTADO[status] ?? 'Error inesperado del servidor';
  const detalle: DetalleError[] = [];
  let codigo: string | null = null;

  if (typeof datos === 'object' && datos !== null) {
    const cuerpo = datos as Record<string, unknown>;
    if (typeof cuerpo.error === 'string' && cuerpo.error.length > 0) {
      mensaje = cuerpo.error;
    }
    if (typeof cuerpo.codigo === 'string') codigo = cuerpo.codigo;
    if (Array.isArray(cuerpo.detalle)) {
      for (const item of cuerpo.detalle) {
        if (typeof item === 'object' && item !== null) {
          const { campo, mensaje: texto } = item as Record<string, unknown>;
          if (typeof campo === 'string' && typeof texto === 'string') {
            detalle.push({ campo, mensaje: texto });
          }
        }
      }
    }
  }
  return { mensaje, detalle, codigo };
}

export async function peticion<T>(ruta: string, metodo: Metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const cabeceras: Record<string, string> = { Accept: 'application/json' };
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';

  const sesion = obtenerSesion();
  if (sesion) cabeceras.Authorization = `Bearer ${sesion.token}`;

  // El CLIENTE envía su entidad activa; el GESTOR la lleva en su propio JWT.
  const entidad = obtenerEntidadActiva();
  if (entidad) cabeceras['X-Entidad-Id'] = entidad.id;

  let respuesta: Response;
  try {
    respuesta = await fetch(`${configuracion.baseUrl}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor. Inténtalo de nuevo en unos segundos.');
  }

  const datos = await leerJson(respuesta);

  if (!respuesta.ok) {
    const { mensaje, detalle, codigo } = extraerError(datos, respuesta.status);
    if (respuesta.status === 401 && sesion) configuracion.alNoAutorizado?.();
    // Si suspenden el centro activo del cliente, se olvida para que vuelva a elegir.
    if (codigo === ENTIDAD_SUSPENDIDA && sesion?.usuario.rol === 'CLIENTE') limpiarEntidadActiva();
    throw new ApiError(respuesta.status, mensaje, detalle, codigo);
  }

  return datos as T;
}

export const id = (valor: string): string => encodeURIComponent(valor);

export const api = {
  auth: {
    login: (datos: LoginInput) => peticion<AuthResponse>('/api/auth/login', 'POST', datos),
    registro: (datos: RegistroInput) => peticion<AuthResponse>('/api/auth/registro', 'POST', datos),
    google: (idToken: string) => peticion<AuthResponse>('/api/auth/google', 'POST', { idToken }),
  },
  perdidas: {
    listar: () => peticion<Perdida[]>('/api/perdidas'),
    listarTodas: () => peticion<Perdida[]>('/api/perdidas/admin'),
    obtener: (perdidaId: string) => peticion<Perdida>(`/api/perdidas/${id(perdidaId)}`),
    crear: (datos: PerdidaInput) => peticion<Perdida>('/api/perdidas', 'POST', datos),
    editar: (perdidaId: string, datos: PerdidaInput) =>
      peticion<Perdida>(`/api/perdidas/${id(perdidaId)}`, 'PATCH', datos),
    cerrar: (perdidaId: string) => peticion<Perdida>(`/api/perdidas/${id(perdidaId)}/cerrar`, 'POST'),
    corregirEstado: (perdidaId: string, estado: EstadoPerdida) =>
      peticion<Perdida>(`/api/perdidas/${id(perdidaId)}/estado`, 'PATCH', { estado }),
    eliminar: (perdidaId: string) => peticion<void>(`/api/perdidas/${id(perdidaId)}`, 'DELETE'),
  },
  hallazgos: {
    listarPublicos: () => peticion<HallazgoPublico[]>('/api/hallazgos'),
    obtenerPublico: (hallazgoId: string) => peticion<HallazgoPublico>(`/api/hallazgos/${id(hallazgoId)}`),
    listarAdmin: () => peticion<HallazgoAdmin[]>('/api/hallazgos/admin'),
    obtenerAdmin: (hallazgoId: string) => peticion<HallazgoAdmin>(`/api/hallazgos/admin/${id(hallazgoId)}`),
    crear: (datos: HallazgoInput) => peticion<HallazgoAdmin>('/api/hallazgos', 'POST', datos),
    corregirEstado: (hallazgoId: string, estado: EstadoHallazgo) =>
      peticion<HallazgoAdmin>(`/api/hallazgos/${id(hallazgoId)}/estado`, 'PATCH', { estado }),
    eliminar: (hallazgoId: string) => peticion<void>(`/api/hallazgos/${id(hallazgoId)}`, 'DELETE'),
  },
  coincidencias: {
    paraPerdida: (perdidaId: string) =>
      peticion<Coincidencia[]>(`/api/coincidencias/perdidas/${id(perdidaId)}`),
    paraHallazgo: (hallazgoId: string) =>
      peticion<CoincidenciaPerdida[]>(`/api/coincidencias/hallazgos/${id(hallazgoId)}`),
  },
  reclamaciones: {
    crear: (datos: ReclamacionInput) => peticion<Reclamacion>('/api/reclamaciones', 'POST', datos),
    mias: () => peticion<MiReclamacion[]>('/api/reclamaciones/mis'),
    todas: () => peticion<Reclamacion[]>('/api/reclamaciones'),
    detalle: (reclamacionId: string) => peticion<ReclamacionDetalle>(`/api/reclamaciones/${id(reclamacionId)}`),
    aprobar: (reclamacionId: string) =>
      peticion<Reclamacion>(`/api/reclamaciones/${id(reclamacionId)}/aprobar`, 'POST'),
    rechazar: (reclamacionId: string) =>
      peticion<Reclamacion>(`/api/reclamaciones/${id(reclamacionId)}/rechazar`, 'POST'),
    entregar: (reclamacionId: string) =>
      peticion<Reclamacion>(`/api/reclamaciones/${id(reclamacionId)}/entregar`, 'POST'),
    corregirEstado: (reclamacionId: string, estado: EstadoReclamacion) =>
      peticion<Reclamacion>(`/api/reclamaciones/${id(reclamacionId)}/estado`, 'PATCH', { estado }),
    eliminar: (reclamacionId: string) => peticion<void>(`/api/reclamaciones/${id(reclamacionId)}`, 'DELETE'),
  },
};
