// Cálculos del panel de estadísticas. Funciones puras (reciben "ahora" para
// poder probarlas) a partir de los listados que ya devuelve la API.
import type { EstadoHallazgo, HallazgoPublico, Reclamacion, Zona } from '../types/entities';

const DIA = 24 * 60 * 60 * 1000;

export interface Fila {
  etiqueta: string;
  valor: number;
}

export interface Semana {
  /** Etiqueta corta del eje: día de inicio ("4 dic"). */
  etiqueta: string;
  /** Rango completo para el tooltip y la tabla ("4–10 dic"). */
  rango: string;
}

export interface ActividadSemanal {
  semanas: Semana[];
  encontrados: number[];
  devueltos: number[];
}

function inicioDelDia(fecha: Date): number {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()).getTime();
}

/** Días completos entre una fecha y hoy (0 = hoy). */
export function diasAtras(fecha: string | Date, ahora: Date): number {
  return Math.round((inicioDelDia(ahora) - inicioDelDia(new Date(fecha))) / DIA);
}

const formatoDia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const quitarPunto = (texto: string): string => texto.replace('.', '');

/**
 * Objetos encontrados (por fecha de hallazgo) y devueltos (por fecha de
 * entrega) en las últimas `numero` semanas, de la más antigua a la actual.
 * Cada semana son 7 días que terminan en hoy, hoy-7, hoy-14…
 */
export function actividadSemanal(
  hallazgos: Pick<HallazgoPublico, 'fecha_encuentro'>[],
  reclamaciones: Pick<Reclamacion, 'fecha_entrega'>[],
  ahora: Date = new Date(),
  numero = 8,
): ActividadSemanal {
  const encontrados = new Array<number>(numero).fill(0);
  const devueltos = new Array<number>(numero).fill(0);
  const indice = (fecha: string): number => {
    const dias = diasAtras(fecha, ahora);
    if (dias < 0 || dias >= numero * 7) return -1;
    return numero - 1 - Math.floor(dias / 7);
  };
  for (const hallazgo of hallazgos) {
    const i = indice(hallazgo.fecha_encuentro);
    if (i >= 0) encontrados[i] += 1;
  }
  for (const reclamacion of reclamaciones) {
    if (!reclamacion.fecha_entrega) continue;
    const i = indice(reclamacion.fecha_entrega);
    if (i >= 0) devueltos[i] += 1;
  }

  const hoy = inicioDelDia(ahora);
  const semanas = Array.from({ length: numero }, (_, i) => {
    const fin = new Date(hoy - (numero - 1 - i) * 7 * DIA);
    const inicio = new Date(fin.getTime() - 6 * DIA);
    const textoInicio = quitarPunto(formatoDia.format(inicio));
    const textoFin = quitarPunto(formatoDia.format(fin));
    return { etiqueta: textoInicio, rango: `${textoInicio} – ${textoFin}` };
  });
  return { semanas, encontrados, devueltos };
}

/** Proporción de objetos ya devueltos a su dueño. */
export function tasaDevolucion(hallazgos: Pick<HallazgoPublico, 'estado'>[]): {
  devueltos: number;
  total: number;
  porcentaje: number;
} {
  const devueltos = hallazgos.filter((h) => h.estado === 'ENTREGADO').length;
  const total = hallazgos.length;
  return { devueltos, total, porcentaje: total === 0 ? 0 : Math.round((devueltos / total) * 100) };
}

/** Días de media entre que se encuentra un objeto y se entrega (null si no hay entregas). */
export function diasMediosHastaEntrega(
  hallazgos: Pick<HallazgoPublico, 'id' | 'fecha_encuentro'>[],
  reclamaciones: Pick<Reclamacion, 'hallazgo_id' | 'fecha_entrega'>[],
): number | null {
  const encontrado = new Map(hallazgos.map((h) => [h.id, h.fecha_encuentro]));
  const duraciones: number[] = [];
  for (const reclamacion of reclamaciones) {
    const fecha = encontrado.get(reclamacion.hallazgo_id);
    if (!reclamacion.fecha_entrega || !fecha) continue;
    duraciones.push(Math.max(0, (new Date(reclamacion.fecha_entrega).getTime() - new Date(fecha).getTime()) / DIA));
  }
  if (duraciones.length === 0) return null;
  return duraciones.reduce((a, b) => a + b, 0) / duraciones.length;
}

/** Objetos en custodia que llevan más de `dias` días esperando a su dueño. */
export function enCustodiaMasDe<T extends Pick<HallazgoPublico, 'estado' | 'fecha_encuentro'>>(
  hallazgos: T[],
  dias = 30,
  ahora: Date = new Date(),
): T[] {
  return hallazgos.filter((h) => h.estado === 'EN_CUSTODIA' && diasAtras(h.fecha_encuentro, ahora) > dias);
}

function contar(valores: string[]): Fila[] {
  const cuentas = new Map<string, number>();
  for (const valor of valores) cuentas.set(valor, (cuentas.get(valor) ?? 0) + 1);
  return [...cuentas.entries()]
    .map(([etiqueta, valor]) => ({ etiqueta, valor }))
    .sort((a, b) => b.valor - a.valor || a.etiqueta.localeCompare(b.etiqueta, 'es'));
}

/** Objetos por categoría, de más a menos. */
export function porCategoria(hallazgos: Pick<HallazgoPublico, 'categoria'>[]): Fila[] {
  return contar(hallazgos.map((h) => h.categoria));
}

/** Objetos por zona, de más a menos ("Sin zona" si no consta). */
export function porZona(hallazgos: Pick<HallazgoPublico, 'zona_id'>[], zonas: Pick<Zona, 'id' | 'nombre'>[]): Fila[] {
  const nombre = new Map(zonas.map((z) => [z.id, z.nombre]));
  return contar(hallazgos.map((h) => (h.zona_id ? (nombre.get(h.zona_id) ?? 'Otra zona') : 'Sin zona')));
}

/** Reparto actual por estado, en el orden del ciclo de vida. */
export function porEstado(hallazgos: Pick<HallazgoPublico, 'estado'>[]): Record<EstadoHallazgo, number> {
  const reparto: Record<EstadoHallazgo, number> = { EN_CUSTODIA: 0, RESERVADO: 0, ENTREGADO: 0 };
  for (const h of hallazgos) reparto[h.estado] += 1;
  return reparto;
}

export interface ResumenEntidad {
  id: string;
  nombre: string;
  activa: boolean;
  registrados: number;
  devueltos: number;
  porcentaje: number;
  pendientes: number;
  esperandoMucho: number;
}

/** Comparativa por entidad para el superadmin. */
export function resumenPorEntidad(
  entidades: Array<{ id: string; nombre: string; activa: boolean }>,
  hallazgos: Pick<HallazgoPublico, 'entidad_id' | 'estado' | 'fecha_encuentro'>[],
  reclamaciones: Pick<Reclamacion, 'entidad_id' | 'estado'>[],
  ahora: Date = new Date(),
): ResumenEntidad[] {
  return entidades
    .map((entidad) => {
      const propios = hallazgos.filter((h) => h.entidad_id === entidad.id);
      const { devueltos, total, porcentaje } = tasaDevolucion(propios);
      return {
        id: entidad.id,
        nombre: entidad.nombre,
        activa: entidad.activa,
        registrados: total,
        devueltos,
        porcentaje,
        pendientes: reclamaciones.filter((r) => r.entidad_id === entidad.id && r.estado === 'PENDIENTE').length,
        esperandoMucho: enCustodiaMasDe(propios, 30, ahora).length,
      };
    })
    .sort((a, b) => b.registrados - a.registrados || a.nombre.localeCompare(b.nombre, 'es'));
}

/** "3,5" con coma decimal y como mucho un decimal. */
export function formatearDecimal(valor: number): string {
  return valor.toLocaleString('es-ES', { maximumFractionDigits: 1 });
}
