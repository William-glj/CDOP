import { z } from 'zod';

/** Tamaño máximo de la imagen codificada (≈ 1,1 MB de fichero). */
export const IMAGEN_MAX_CARACTERES = 1_500_000;

const DATA_URL = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const RUTA_EJEMPLO = /^\/ejemplos\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;

/**
 * Foto opcional de un objeto: una data URL JPEG/PNG/WebP (la reduce el
 * navegador antes de enviarla) o la ruta de una foto de ejemplo del frontend.
 * `null` elimina la foto. No se aceptan URLs externas para no cargar
 * contenido de terceros en el navegador de otros usuarios.
 */
export const imagenSchema = z
  .string()
  .max(IMAGEN_MAX_CARACTERES, 'La imagen es demasiado grande (máximo 1 MB)')
  .refine((valor) => DATA_URL.test(valor) || RUTA_EJEMPLO.test(valor), {
    message: 'La imagen debe ser JPEG, PNG o WebP',
  })
  .nullable();
