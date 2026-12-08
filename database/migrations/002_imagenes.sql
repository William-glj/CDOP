-- 002_imagenes.sql
-- Foto opcional de cada pérdida y de cada hallazgo.
-- Guarda una imagen como data URL (JPEG/PNG/WebP en base64, ya reducida en el
-- navegador) o la ruta de una foto de ejemplo servida por el frontend (/ejemplos/...).
-- Idempotente: se puede ejecutar varias veces sin error.

ALTER TABLE perdidas ADD COLUMN IF NOT EXISTS imagen TEXT;
ALTER TABLE hallazgos ADD COLUMN IF NOT EXISTS imagen TEXT;
