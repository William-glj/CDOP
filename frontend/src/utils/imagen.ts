// Fotos de los objetos: validación y reducción en el navegador antes de enviarlas.
// La foto viaja a la API como data URL JPEG ya reducida (≈ 100-200 KB), así que
// el backend no necesita almacenamiento de ficheros aparte.

export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Tamaño máximo del fichero que elige el usuario (antes de reducirlo). */
export const MAX_BYTES_ORIGINAL = 15 * 1024 * 1024;

/** Lado mayor de la foto reducida, en píxeles. */
export const LADO_MAXIMO = 1000;

/** Límite de la data URL resultante; coincide con el del backend. */
export const MAX_CARACTERES_DATA_URL = 1_500_000;

const DATA_URL_SEGURA = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const RUTA_EJEMPLO = /^\/ejemplos\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;

/** Devuelve el mensaje de error del archivo elegido, o null si es válido. */
export function validarArchivoImagen(archivo: { type: string; size: number }): string | null {
  if (!(TIPOS_IMAGEN as readonly string[]).includes(archivo.type)) {
    return 'Formato no admitido. Usa una foto JPG, PNG o WebP.';
  }
  if (archivo.size > MAX_BYTES_ORIGINAL) {
    return 'La foto es demasiado grande (máximo 15 MB).';
  }
  return null;
}

/** Medidas para que el lado mayor no pase de `maximo`, conservando la proporción. */
export function medidasReducidas(ancho: number, alto: number, maximo = LADO_MAXIMO): { ancho: number; alto: number } {
  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  return { ancho: Math.max(1, Math.round(ancho * escala)), alto: Math.max(1, Math.round(alto * escala)) };
}

/**
 * Solo se pintan fotos que sean data URLs de imagen o fotos de ejemplo propias:
 * así una respuesta manipulada no puede cargar recursos de terceros.
 */
export function esImagenSegura(src: string | null | undefined): src is string {
  return typeof src === 'string' && (DATA_URL_SEGURA.test(src) || RUTA_EJEMPLO.test(src));
}

/** Reduce la foto a JPEG de como mucho LADO_MAXIMO px y la devuelve como data URL. */
export async function reducirImagen(archivo: File): Promise<string> {
  const error = validarArchivoImagen(archivo);
  if (error) throw new Error(error);

  let mapa: ImageBitmap;
  try {
    mapa = await createImageBitmap(archivo);
  } catch {
    throw new Error('No se ha podido leer la imagen. Prueba con otra foto.');
  }

  const { ancho, alto } = medidasReducidas(mapa.width, mapa.height);
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const contexto = lienzo.getContext('2d');
  if (!contexto) throw new Error('Tu navegador no permite procesar imágenes.');
  // Fondo blanco: los PNG con transparencia no quedan negros al pasar a JPEG.
  contexto.fillStyle = '#ffffff';
  contexto.fillRect(0, 0, ancho, alto);
  contexto.drawImage(mapa, 0, 0, ancho, alto);
  mapa.close();

  for (const calidad of [0.82, 0.7, 0.55]) {
    const dataUrl = lienzo.toDataURL('image/jpeg', calidad);
    if (dataUrl.length <= MAX_CARACTERES_DATA_URL) return dataUrl;
  }
  throw new Error('La foto sigue siendo demasiado grande. Prueba con otra.');
}
