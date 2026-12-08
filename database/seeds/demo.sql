-- demo.sql
-- Datos de demostración multi-entidad (se aplican tras la migración inicial).
-- Contraseña de todas las cuentas de demo: "Password123!".

INSERT INTO entidades (id, nombre, tipo, slug, activa) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Instituto Demo', 'Instituto', 'instituto-demo', TRUE),
  ('10000000-0000-4000-8000-000000000002', 'Gimnasio Demo', 'Gimnasio', 'gimnasio-demo', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO zonas (id, entidad_id, nombre, descripcion, activa) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Biblioteca', 'Planta baja, ala este', TRUE),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Cafetería', 'Edificio principal', TRUE),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Aula 3B', 'Segunda planta', TRUE),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Sala de pesas', 'Zona de musculación', TRUE),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'Vestuarios', 'Planta baja', TRUE),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', 'Piscina', 'Zona de natación', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO usuarios (id, nombre, email, password_hash, rol, entidad_id) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Superadmin Demo', 'superadmin@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'SUPERADMIN', NULL),
  ('00000000-0000-4000-8000-000000000002', 'Gestora Instituto', 'gestor@instituto.demo', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'GESTOR', '10000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000003', 'Gestor Gimnasio', 'gestor@gimnasio.demo', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'GESTOR', '10000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000004', 'Cliente Demo', 'cliente@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL),
  ('00000000-0000-4000-8000-000000000005', 'Marta López', 'marta@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO usuarios_entidades (usuario_id, entidad_id) VALUES
  ('00000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002')
ON CONFLICT (usuario_id, entidad_id) DO NOTHING;

INSERT INTO perdidas (id, entidad_id, zona_id, usuario_id, categoria, descripcion, fecha_estimada, imagen, estado) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004', 'Electrónica', 'Portátil negro con funda gris', '2026-12-01', '/ejemplos/portatil.jpg', 'ABIERTA'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000004', 'Papelería', 'Estuche azul con nombre escrito dentro', '2026-12-02', '/ejemplos/estuche.jpg', 'ABIERTA'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000005', 'Accesorios', 'Toalla y candado de taquilla', '2026-12-03', '/ejemplos/llavero.jpg', 'ABIERTA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO hallazgos (id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen, estado) VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Electrónica', 'Portátil negro encontrado en la biblioteca', 'Pegatina roja en la tapa', '2026-12-02', '/ejemplos/portatil.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Papelería', 'Estuche azul encontrado en la cafetería', 'Tiene las iniciales M.L. escritas dentro', '2026-12-02', '/ejemplos/estuche.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000003', 'Accesorios', 'Botella metálica en la sala de pesas', 'Adhesivo de un club de natación en la base', '2026-12-03', '/ejemplos/balon.jpg', 'EN_CUSTODIA')
ON CONFLICT (id) DO NOTHING;

INSERT INTO reclamaciones (id, entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion, estado) VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004', 'Pegatina roja en la tapa', 'PENDIENTE')
ON CONFLICT (id) DO NOTHING;
