// Ayudas de texto para conserjería: compara la respuesta del alumno con la nota privada.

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
 * Es solo una pista visual: la decisión final la toma siempre la persona de conserjería.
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
