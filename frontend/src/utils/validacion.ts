// Validaciones de formularios en cliente. Reflejan las reglas Zod del backend
// para dar feedback inmediato (el backend sigue validando siempre).
import { aDate, fechaHoy } from './formato';

export type Errores = Record<string, string>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

export const PASSWORD_MINIMA = 8;

export function esEmail(valor: string): boolean {
  return EMAIL.test(valor.trim());
}

export function esFechaValida(valor: string): boolean {
  return FECHA.test(valor) && aDate(valor) !== null;
}

export function esFechaFutura(valor: string): boolean {
  return valor > fechaHoy();
}

export function hayErrores(errores: Errores): boolean {
  return Object.keys(errores).length > 0;
}

/** "Biblioteca, cafetería ,, Gimnasio" → ["Biblioteca", "cafetería", "Gimnasio"] sin duplicados. */
export function parsearZonas(texto: string): string[] {
  const vistas = new Set<string>();
  const zonas: string[] = [];
  for (const trozo of texto.split(',')) {
    const zona = trozo.trim();
    const clave = zona.toLowerCase();
    if (zona && !vistas.has(clave)) {
      vistas.add(clave);
      zonas.push(zona);
    }
  }
  return zonas;
}

export function validarLogin(datos: { email: string; password: string }): Errores {
  const errores: Errores = {};
  if (!datos.email.trim()) errores.email = 'Introduce tu email';
  else if (!esEmail(datos.email)) errores.email = 'El email no tiene un formato válido';
  if (!datos.password) errores.password = 'Introduce tu contraseña';
  return errores;
}

export function validarRegistro(datos: {
  nombre: string;
  email: string;
  password: string;
  confirmacion: string;
}): Errores {
  const errores: Errores = {};
  if (!datos.nombre.trim()) errores.nombre = 'Introduce tu nombre';
  else if (datos.nombre.trim().length > 200) errores.nombre = 'El nombre es demasiado largo';
  if (!datos.email.trim()) errores.email = 'Introduce tu email';
  else if (!esEmail(datos.email)) errores.email = 'El email no tiene un formato válido';
  if (datos.password.length < PASSWORD_MINIMA) {
    errores.password = `La contraseña debe tener al menos ${PASSWORD_MINIMA} caracteres`;
  }
  if (datos.confirmacion !== datos.password) errores.confirmacion = 'Las contraseñas no coinciden';
  return errores;
}

function validarFechaPasada(valor: string, obligatoria: boolean): string | null {
  if (!valor) return obligatoria ? 'Indica la fecha' : null;
  if (!esFechaValida(valor)) return 'La fecha no es válida';
  if (esFechaFutura(valor)) return 'La fecha no puede ser futura';
  return null;
}

export function validarPerdida(datos: {
  categoria: string;
  descripcion: string;
  fecha_estimada: string;
  zonas_posibles: string[];
}): Errores {
  const errores: Errores = {};
  if (!datos.categoria.trim()) errores.categoria = 'Elige una categoría';
  if (datos.descripcion.trim().length < 5) errores.descripcion = 'Describe el objeto (mínimo 5 caracteres)';
  const errorFecha = validarFechaPasada(datos.fecha_estimada, false);
  if (errorFecha) errores.fecha_estimada = errorFecha;
  if (datos.zonas_posibles.length === 0) errores.zonas_posibles = 'Indica al menos una zona';
  return errores;
}

export function validarHallazgo(datos: {
  categoria: string;
  descripcion_publica: string;
  nota_privada: string;
  zona_encuentro: string;
  fecha_encuentro: string;
}): Errores {
  const errores: Errores = {};
  if (!datos.categoria.trim()) errores.categoria = 'Elige una categoría';
  if (datos.descripcion_publica.trim().length < 5) {
    errores.descripcion_publica = 'Escribe una descripción pública (mínimo 5 caracteres)';
  }
  if (datos.nota_privada.trim().length < 3) {
    errores.nota_privada = 'Añade un detalle privado para verificar al dueño';
  }
  if (!datos.zona_encuentro.trim()) errores.zona_encuentro = 'Indica dónde se encontró';
  const errorFecha = validarFechaPasada(datos.fecha_encuentro, true);
  if (errorFecha) errores.fecha_encuentro = errorFecha;
  return errores;
}

export function validarReclamacion(datos: { perdida_id: string; respuesta_verificacion: string }): Errores {
  const errores: Errores = {};
  if (!datos.perdida_id) errores.perdida_id = 'Elige a cuál de tus pérdidas corresponde';
  if (datos.respuesta_verificacion.trim().length < 3) {
    errores.respuesta_verificacion = 'Describe un detalle que solo el dueño conocería';
  }
  return errores;
}
