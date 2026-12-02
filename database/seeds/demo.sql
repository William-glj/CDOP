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
