import type { Estado } from '../types/entities';

export interface InfoEstado {
  texto: string;
  clase: string;
}

// Clases completas (no generadas dinámicamente) para que Tailwind las detecte.
const ESTADOS: Record<Estado, InfoEstado> = {
  ABIERTA: { texto: 'Abierta', clase: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  RESUELTA: { texto: 'Resuelta', clase: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  CERRADA: { texto: 'Cerrada', clase: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
  EN_CUSTODIA: { texto: 'En custodia', clase: 'bg-sky-50 text-sky-700 ring-sky-600/20' },
  RESERVADO: { texto: 'Reservado', clase: 'bg-violet-50 text-violet-700 ring-violet-600/20' },
  ENTREGADO: { texto: 'Entregado', clase: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  PENDIENTE: { texto: 'Pendiente', clase: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
  APROBADA: { texto: 'Aprobada', clase: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  RECHAZADA: { texto: 'Rechazada', clase: 'bg-rose-50 text-rose-700 ring-rose-600/20' },
};

export function infoEstado(estado: Estado): InfoEstado {
  return ESTADOS[estado];
}

const SOLO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Convierte "YYYY-MM-DD" o un ISO completo en Date (las fechas sin hora se toman en hora local). */
export function aDate(valor: string): Date | null {
  const soloFecha = SOLO_FECHA.exec(valor);
  const fecha = soloFecha
    ? new Date(Number(soloFecha[1]), Number(soloFecha[2]) - 1, Number(soloFecha[3]))
    : new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

const formateador = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatearFecha(valor: string | null | undefined): string {
  if (!valor) return '—';
  const fecha = aDate(valor);
  return fecha ? formateador.format(fecha) : '—';
}

function dosDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

/** Formato "YYYY-MM-DD" (para <input type="date">) usando la fecha local. */
export function aFechaInput(valor: string | Date | null | undefined): string {
  if (!valor) return '';
  const fecha = typeof valor === 'string' ? aDate(valor) : valor;
  if (!fecha) return '';
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`;
}

export function fechaHoy(): string {
  return aFechaInput(new Date());
}

export function pluralizar(cantidad: number, singular: string, plural: string): string {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`;
}

/** Recorta un texto largo añadiendo "…". */
export function resumir(texto: string, maximo = 80): string {
  const limpio = texto.trim();
  return limpio.length <= maximo ? limpio : `${limpio.slice(0, maximo - 1).trimEnd()}…`;
}
