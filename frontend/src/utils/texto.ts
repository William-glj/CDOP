// Ayudas de texto para el gestor: compara la respuesta del cliente con la nota privada.

const PALABRAS_VACIAS = new Set([
  'con', 'del', 'las', 'los', 'una', 'uno', 'unos', 'unas', 'por', 'para', 'que',
  'muy', 'mas', 'pero', 'como', 'esta', 'este', 'tiene', 'hay', 'sus', 'mis',
]);

/** Minúsculas y sin tildes: "Cafetería" → "cafeteria". */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

export function palabrasSignificativas(texto: string): Set<string> {
  const palabras = normalizarTexto(texto)
    .split(/[^a-z0-9ñ]+/)
    .filter((p) => p.length >= 3 && !PALABRAS_VACIAS.has(p));
  return new Set(palabras);
}

/**
 * Porcentaje (0-1) de palabras de la nota privada que aparecen en la respuesta.
 * Es solo una pista visual: la decisión final la toma siempre la persona del gestor.
 */
export function similitudPalabras(respuesta: string, notaPrivada: string): number {
  const referencia = palabrasSignificativas(notaPrivada);
  if (referencia.size === 0) return 0;
  const candidatas = palabrasSignificativas(respuesta);
  let comunes = 0;
  for (const palabra of referencia) {
    if (candidatas.has(palabra)) comunes += 1;
  }
  return comunes / referencia.size;
}

/**
 * Puntuación de referencia del motor de coincidencias (la misma que usa la
 * vista del cliente para mapear puntos a porcentaje).
 */
export const PUNTUACION_COMPATIBILIDAD_REFERENCIA = 10;

/** Desglose del indicador de coincidencia combinado (nota privada + objeto). */
export interface DesgloseCoincidencia {
  /** Porcentaje (0-100) de palabras de la nota privada presentes en la respuesta. */
  notaPrivada: number;
  /** Puntos de compatibilidad entre la pérdida y el hallazgo (categoría, zona, fecha, palabras). */
  puntosCompatibilidad: number;
  /** Puntos de compatibilidad normalizados a porcentaje (0-100). */
  compatibilidad: number;
  /** Total combinado (0-100): media de los dos factores. */
  total: number;
}

/**
 * Combina dos señales en un único porcentaje:
 * 1) la coincidencia de palabras entre la nota privada y la respuesta del cliente, y
 * 2) los puntos de compatibilidad entre la pérdida reportada y el objeto encontrado.
 */
export function calcularCoincidenciaCombinada(
  respuesta: string,
  notaPrivada: string,
  puntosCompatibilidad: number,
): DesgloseCoincidencia {
  const notaPrivadaPct = Math.round(similitudPalabras(respuesta, notaPrivada) * 100);
  const compatibilidadPct = Math.min(
    100,
    Math.round((puntosCompatibilidad / PUNTUACION_COMPATIBILIDAD_REFERENCIA) * 100),
  );
  return {
    notaPrivada: notaPrivadaPct,
    puntosCompatibilidad,
    compatibilidad: compatibilidadPct,
    total: Math.round((notaPrivadaPct + compatibilidadPct) / 2),
  };
}
