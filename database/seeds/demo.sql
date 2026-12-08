-- demo.sql
-- Datos de demostración (se aplican tras la migración inicial).
-- Contraseña de todas las cuentas de demo: "Password123!".

INSERT INTO usuarios (id, nombre, email, password_hash, rol) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Conserje Demo', 'conserje@demo.edu', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CONSERJERIA'),
  ('00000000-0000-0000-0000-000000000002', 'Alumno Demo', 'alumno@demo.edu', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'ALUMNO'),
  ('00000000-0000-0000-0000-000000000003', 'Marta López', 'marta@demo.edu', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'ALUMNO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO perdidas (id, alumno_id, categoria, descripcion, fecha_estimada, zonas_posibles, estado) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Electrónica', 'Portátil negro con funda gris', '2026-12-01', ARRAY['Biblioteca', 'Cafetería'], 'ABIERTA'),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', 'Accesorios', 'Auriculares blancos inalámbricos', '2026-11-20', ARRAY['Aula 3B'], 'CERRADA'),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000003', 'Papelería', 'Estuche azul con nombre escrito dentro', '2026-12-02', ARRAY['Cafetería'], 'ABIERTA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO hallazgos (id, conserje_id, categoria, descripcion_publica, nota_privada, zona_encuentro, fecha_encuentro, estado) VALUES
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Electrónica', 'Portátil negro encontrado en la biblioteca', 'Pegatina roja en la tapa', 'Biblioteca', '2026-12-02', 'EN_CUSTODIA'),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Papelería', 'Estuche azul encontrado en la cafetería', 'Tiene las iniciales M.L. escritas dentro', 'Cafetería', '2026-12-02', 'EN_CUSTODIA'),
  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Accesorios', 'Auriculares blancos', 'Cable desgastado en el conector', 'Aula 3B', '2026-11-25', 'ENTREGADO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reclamaciones (id, perdida_id, hallazgo_id, alumno_id, respuesta_verificacion, estado) VALUES
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Pegatina roja en la tapa', 'PENDIENTE')
ON CONFLICT (id) DO NOTHING;

-- Más objetos encontrados, uno por categoría, para que el catálogo tenga variedad.
INSERT INTO hallazgos (id, conserje_id, categoria, descripcion_publica, nota_privada, zona_encuentro, fecha_encuentro, estado) VALUES
  ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Ropa', 'Sudadera negra con capucha y estampado blanco', 'Talla M, con una inicial bordada en la etiqueta', 'Gimnasio', '2026-12-03', 'EN_CUSTODIA'),
  ('20000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001', 'Llaves', 'Llave con un llavero de Spiderman', 'La llave tiene el número 14 grabado', 'Pasillo principal', '2026-12-04', 'EN_CUSTODIA'),
  ('20000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001', 'Deporte', 'Balón de fútbol blanco y rojo', 'Tiene una firma en rotulador negro', 'Patio', '2026-12-04', 'EN_CUSTODIA'),
  ('20000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001', 'Documentación', 'Pasaporte con tapa granate', 'A nombre de una alumna de 2º de bachillerato', 'Salón de actos', '2026-12-05', 'EN_CUSTODIA')
ON CONFLICT (id) DO NOTHING;

-- Fotos de ejemplo (requiere la migración 002_imagenes.sql). Las fotos están en
-- frontend/public/ejemplos y sus créditos en frontend/public/ejemplos/CREDITOS.md.
-- Solo se ponen si el objeto aún no tiene foto, para no pisar las que suba el usuario.
UPDATE perdidas AS p SET imagen = f.imagen
  FROM (VALUES
    ('10000000-0000-0000-0000-000000000001'::uuid, '/ejemplos/portatil.jpg'),
    ('10000000-0000-0000-0000-000000000002'::uuid, '/ejemplos/auriculares.jpg'),
    ('10000000-0000-0000-0000-000000000003'::uuid, '/ejemplos/estuche.jpg')
  ) AS f(id, imagen)
 WHERE p.id = f.id AND p.imagen IS NULL;

UPDATE hallazgos AS h SET imagen = f.imagen
  FROM (VALUES
    ('20000000-0000-0000-0000-000000000001'::uuid, '/ejemplos/portatil.jpg'),
    ('20000000-0000-0000-0000-000000000002'::uuid, '/ejemplos/estuche.jpg'),
    ('20000000-0000-0000-0000-000000000003'::uuid, '/ejemplos/auriculares.jpg'),
    ('20000000-0000-0000-0000-000000000004'::uuid, '/ejemplos/sudadera.jpg'),
    ('20000000-0000-0000-0000-000000000005'::uuid, '/ejemplos/llavero.jpg'),
    ('20000000-0000-0000-0000-000000000006'::uuid, '/ejemplos/balon.jpg'),
    ('20000000-0000-0000-0000-000000000007'::uuid, '/ejemplos/pasaportes.jpg')
  ) AS f(id, imagen)
 WHERE h.id = f.id AND h.imagen IS NULL;
