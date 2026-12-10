-- demo.sql
-- Datos de demostración multi-entidad (se aplican tras la migración inicial).
-- Contraseña de todas las cuentas de demo: "Password123!".

BEGIN;

-- Entidades y zonas originales que aparecen en el selector de la aplicación.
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

-- Cuentas originales de administración, gestión y atención a clientes.
INSERT INTO usuarios (id, nombre, email, password_hash, rol, entidad_id) VALUES
  ('00000000-0000-4000-8000-000000000001', 'Superadmin Demo', 'superadmin@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'SUPERADMIN', NULL),
  ('00000000-0000-4000-8000-000000000002', 'Gestora Instituto', 'gestor@instituto.demo', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'GESTOR', '10000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000003', 'Gestor Gimnasio', 'gestor@gimnasio.demo', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'GESTOR', '10000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000004', 'Cliente Demo', 'cliente@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL),
  ('00000000-0000-4000-8000-000000000005', 'Marta López', 'marta@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL)
ON CONFLICT (id) DO NOTHING;

-- El cliente de demostración puede cambiar entre el instituto y el gimnasio.
INSERT INTO usuarios_entidades (usuario_id, entidad_id) VALUES
  ('00000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001'),
  ('00000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002'),
  ('00000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002')
ON CONFLICT (usuario_id, entidad_id) DO NOTHING;

-- Avisos originales del portátil, del estuche y de la toalla con candado.
INSERT INTO perdidas (id, entidad_id, zona_id, usuario_id, categoria, descripcion, fecha_estimada, imagen, estado) VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004', 'Electrónica', 'Portátil negro con funda gris', '2026-12-01', '/ejemplos/portatil.jpg', 'ABIERTA'),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000004', 'Papelería', 'Estuche azul con nombre escrito dentro', '2026-12-02', '/ejemplos/estuche.jpg', 'ABIERTA'),
  ('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000005', 'Accesorios', 'Toalla y candado de taquilla', '2026-12-03', '/ejemplos/llavero.jpg', 'ABIERTA')
ON CONFLICT (id) DO NOTHING;

-- Objetos originales en custodia, con sus fotos y detalles de verificación.
INSERT INTO hallazgos (id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen, estado) VALUES
  ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Electrónica', 'Portátil negro encontrado en la biblioteca', 'Pegatina roja en la tapa', '2026-12-02', '/ejemplos/portatil.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Papelería', 'Estuche azul encontrado en la cafetería', 'Tiene las iniciales M.L. escritas dentro', '2026-12-02', '/ejemplos/estuche.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000003', 'Accesorios', 'Botella metálica en la sala de pesas', 'Adhesivo de un club de natación en la base', '2026-12-03', '/ejemplos/botella.jpg', 'EN_CUSTODIA')
ON CONFLICT (id) DO NOTHING;

-- Reclamación original del portátil: el cliente identifica la pegatina de la tapa.
INSERT INTO reclamaciones (id, entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion, estado) VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000004', 'Pegatina roja en la tapa', 'PENDIENTE')
ON CONFLICT (id) DO NOTHING;

-- Zonas donde se recogen los objetos del polideportivo escolar y de la entrada del gimnasio.
INSERT INTO zonas (id, entidad_id, nombre, descripcion, activa, creado_en) VALUES
  ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', 'Gimnasio', 'Pista cubierta y gradas junto al patio', TRUE, now() - interval '55 days'),
  ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', 'Recepción', 'Mostrador y tornos de la entrada principal', TRUE, now() - interval '55 days')
ON CONFLICT (id) DO NOTHING;

-- Clientes que participan en los avisos y las recogidas de las últimas ocho semanas.
INSERT INTO usuarios (id, nombre, email, password_hash, rol, entidad_id, creado_en) VALUES
  ('00000000-0000-4000-8000-000000000006', 'Irene Salas', 'irene.salas@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL, now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000007', 'Pablo Ferrer', 'pablo.ferrer@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL, now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000008', 'Lucía Serrano', 'lucia.serrano@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL, now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000009', 'Diego Martín', 'diego.martin@demo.com', '$2b$10$yUcU.Hzn8h/5UdKUZIk9De1AFnh/930lJ9j/cL7cwSBlhEbwMmeSW', 'CLIENTE', NULL, now() - interval '55 days')
ON CONFLICT (id) DO NOTHING;

-- Irene estudia en el instituto y entrena en el gimnasio. Los demás pertenecen a una sola entidad.
INSERT INTO usuarios_entidades (usuario_id, entidad_id, creado_en) VALUES
  ('00000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000001', now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000001', now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', now() - interval '55 days'),
  ('00000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000002', now() - interval '55 days')
ON CONFLICT (usuario_id, entidad_id) DO NOTHING;

-- Avisos de los clientes. La sudadera sigue pendiente de recogida y Diego cerró la búsqueda de sus llaves.
INSERT INTO perdidas (id, entidad_id, zona_id, usuario_id, categoria, descripcion, fecha_estimada, imagen, estado, creado_en) VALUES
  ('30000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000006',
   'Ropa', 'Me dejé la sudadera con capucha en el respaldo de mi silla al salir de clase.',
   now() - interval '6 days', '/ejemplos/sudadera.jpg', 'ABIERTA', now() - interval '6 days'),
  ('30000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000007',
   'Accesorios', 'Después de pagar el bocadillo eché en falta mi cartera de piel negra.',
   now() - interval '44 days', '/ejemplos/cartera.jpg', 'RESUELTA', now() - interval '44 days'),
  ('30000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000004',
   'Electrónica', 'Dejé mi móvil con funda de tapa negra en el banco mientras me cambiaba junto a las taquillas.',
   now() - interval '2 days', '/ejemplos/movil.jpg', 'ABIERTA', now() - interval '2 days'),
  ('30000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000008',
   'Electrónica', 'No encuentro mis auriculares blancos ni su estuche de carga desde que acabé la serie de remo.',
   now() - interval '26 days', '/ejemplos/auriculares.jpg', 'RESUELTA', now() - interval '26 days'),
  ('30000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000009',
   'Llaves', 'Al pasar por los tornos se me cayó un llavero con dos llaves. Volví a recepción a preguntar esa tarde.',
   now() - interval '29 days', '/ejemplos/llavero.jpg', 'CERRADA', now() - interval '29 days')
ON CONFLICT (id) DO NOTHING;

-- Instituto. La conserjería registró cada objeto el mismo día del hallazgo.
-- El balón y el paraguas llevan más de un mes en custodia.
INSERT INTO hallazgos (id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen, estado, creado_en)
SELECT id::uuid, '10000000-0000-4000-8000-000000000001', zona_id::uuid, '00000000-0000-4000-8000-000000000002',
       categoria, descripcion_publica, nota_privada, registro::date, imagen, estado::estado_hallazgo, registro
FROM (VALUES
  ('40000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001', 'Electrónica',
   'Auriculares inalámbricos blancos en su estuche de carga, junto a los ordenadores de consulta.',
   'En el interior de la tapa hay una luna dibujada con rotulador azul.',
   now() - interval '4 days', '/ejemplos/auriculares.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000003', 'Ropa',
   'Sudadera con capucha colgada en el respaldo de la última fila.',
   'La etiqueta de lavado lleva escrito «Irene S.» con bolígrafo verde.',
   now() - interval '6 days', '/ejemplos/sudadera.jpg', 'RESERVADO'),
  ('40000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000002', 'Accesorios',
   'Cartera de piel negra recogida junto al mostrador de los bocadillos.',
   'En el bolsillo de las monedas guardaba una púa de guitarra verde.',
   now() - interval '43 days', '/ejemplos/cartera.jpg', 'ENTREGADO'),
  ('40000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000007', 'Deporte',
   'Balón de fútbol de cuero sintético que quedó en la grada tras el torneo de recreo.',
   'Hay un pequeño número 14 en tinta violeta junto a la válvula.',
   now() - interval '34 days', '/ejemplos/balon.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000003', 'Electrónica',
   'Móvil con funda de tapa negra encontrado debajo de una mesa de la primera fila.',
   'Entre la funda y el teléfono hay una entrada de cine doblada en cuatro.',
   now() - interval '1 day', '/ejemplos/movil.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000002', 'Accesorios',
   'Paraguas plegable blanco con gotas de colores, con su funda, junto a la puerta del patio.',
   'La cinta de la muñeca está reparada con tres puntadas de hilo amarillo.',
   now() - interval '51 days', '/ejemplos/paraguas.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000001', 'Documentación',
   'Dos pasaportes juntos en el escáner de la biblioteca después de la reunión del intercambio.',
   'Entre ambos había un marcapáginas con un dibujo del faro de Cádiz.',
   now() - interval '12 days', '/ejemplos/pasaportes.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000007', 'Llaves',
   'Llavero con dos llaves recogido en el banco que da a la pista cubierta.',
   'La llave más corta lleva grabado el número 42 en el reverso.',
   now() - interval '20 days', '/ejemplos/llavero.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000003', 'Papelería',
   'Calculadora científica sin tapa que quedó en el cajón de una mesa tras el examen.',
   'En la parte trasera tiene una etiqueta con la fracción 22/7 escrita a mano.',
   now() - interval '25 days', NULL, 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000001', 'Accesorios',
   'Gafas de sol sobre la mesa de lectura que está junto al ventanal.',
   'La patilla izquierda lleva un tornillo dorado y la derecha uno plateado.',
   now() - interval '7 days', '/ejemplos/gafas.jpg', 'EN_CUSTODIA')
) AS objetos(id, zona_id, categoria, descripcion_publica, nota_privada, registro, imagen, estado)
ON CONFLICT (id) DO NOTHING;

-- Gimnasio. La botella térmica y el paraguas siguen esperando a sus dueños tras más de un mes.
INSERT INTO hallazgos (id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen, estado, creado_en)
SELECT id::uuid, '10000000-0000-4000-8000-000000000002', zona_id::uuid, '00000000-0000-4000-8000-000000000003',
       categoria, descripcion_publica, nota_privada, registro::date, imagen, estado::estado_hallazgo, registro
FROM (VALUES
  ('40000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000005', 'Accesorios',
   'Toalla azul de microfibra y candado de taquilla recogidos juntos en el banco del fondo.',
   'La presilla de la toalla está cosida con hilo verde y el candado lleva un 27 en la base.',
   now() - interval '6 days', '/ejemplos/toalla.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000015', '20000000-0000-4000-8000-000000000004', 'Accesorios',
   'Botella térmica negra de acero encontrada entre el banco de press y el soporte de discos.',
   'Tiene dos pequeñas estrellas grabadas bajo el tapón.',
   now() - interval '39 days', '/ejemplos/botella.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000016', '20000000-0000-4000-8000-000000000008', 'Accesorios',
   'Gafas de sol plegables con montura oscura, olvidadas en el mostrador de entrada.',
   'En la cara interior del puente están grabadas las letras D.M.',
   now() - interval '7 days', '/ejemplos/gafas.jpg', 'RESERVADO'),
  ('40000000-0000-4000-8000-000000000017', '20000000-0000-4000-8000-000000000004', 'Electrónica',
   'Auriculares blancos con estuche de carga encontrados junto al banco de remo.',
   'Bajo la tapa del estuche hay una margarita de cinco pétalos pintada a mano.',
   now() - interval '26 days', '/ejemplos/auriculares.jpg', 'ENTREGADO'),
  ('40000000-0000-4000-8000-000000000018', '20000000-0000-4000-8000-000000000008', 'Accesorios',
   'Paraguas plegable con estampado de gotas olvidado en el paragüero junto a los tornos.',
   'En la cinta de cierre hay un botón de nácar en forma de flor.',
   now() - interval '48 days', '/ejemplos/paraguas.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000019', '20000000-0000-4000-8000-000000000006', 'Deporte',
   'Pulsera de actividad con correa de silicona recogida al pie del podio de salida.',
   'En el último agujero de la correa hay una pequeña anilla de cobre.',
   now() - interval '11 days', NULL, 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000020', '20000000-0000-4000-8000-000000000008', 'Deporte',
   'Balón de fútbol que un socio dejó en recepción al terminar el partido de la tarde.',
   'Debajo del logotipo se lee «Jueves 8» escrito con rotulador negro.',
   now() - interval '18 days', '/ejemplos/balon.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000021', '20000000-0000-4000-8000-000000000004', 'Deporte',
   'Tres bandas elásticas enrolladas dentro de una bolsa de tela al lado de las espalderas.',
   'La banda de menor resistencia tiene una costura en zigzag de hilo blanco.',
   now() - interval '23 days', NULL, 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000022', '20000000-0000-4000-8000-000000000005', 'Ropa',
   'Sudadera con capucha y bolsillo delantero olvidada en la percha de un vestuario.',
   'En la costura del bolsillo hay cosido un botón rojo de repuesto.',
   now() - interval '8 days', '/ejemplos/sudadera.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000023', '20000000-0000-4000-8000-000000000005', 'Electrónica',
   'Móvil con funda de tapa negra en el banco de los vestuarios, junto a las taquillas.',
   'Bajo la funda hay un billete de metro de Bilbao doblado por la mitad.',
   now() - interval '2 days', '/ejemplos/movil.jpg', 'EN_CUSTODIA'),
  ('40000000-0000-4000-8000-000000000024', '20000000-0000-4000-8000-000000000008', 'Llaves',
   'Llavero con dos llaves encontrado delante de los tornos de recepción.',
   'En la anilla cuelga una medalla ovalada con un galgo en relieve.',
   now() - interval '28 days', '/ejemplos/llavero.jpg', 'EN_CUSTODIA')
) AS objetos(id, zona_id, categoria, descripcion_publica, nota_privada, registro, imagen, estado)
ON CONFLICT (id) DO NOTHING;

-- Instituto. Irene tiene la sudadera reservada y Pablo ya recogió la cartera.
INSERT INTO reclamaciones (id, entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion, estado, creado_en, fecha_aprobacion, fecha_entrega) VALUES
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000004',
   '40000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000006',
   'En la etiqueta de lavado escribí Irene S. con un boli verde.', 'APROBADA',
   now() - interval '5 days', now() - interval '3 days', NULL),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000005',
   '40000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000007',
   'Uso el bolsillo de las monedas para guardar una púa de guitarra verde.', 'APROBADA',
   now() - interval '42 days', now() - interval '41 days', now() - interval '40 days')
ON CONFLICT (id) DO NOTHING;

-- Gimnasio. Marta reconoce la costura de la toalla, pero no recuerda el número del candado.
-- El cliente del móvil describe otra funda. Ambas solicitudes siguen pendientes de revisión.
-- Diego reclamó las gafas sin aviso previo; Lucía ya recogió los auriculares.
-- El adorno descrito por Diego permitió descartar el llavero de recepción.
INSERT INTO reclamaciones (id, entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion, estado, creado_en, fecha_aprobacion, fecha_entrega) VALUES
  ('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000003',
   '40000000-0000-4000-8000-000000000014', '00000000-0000-4000-8000-000000000005',
   'Le cosí la presilla con hilo verde. Del candado solo recuerdo que llevaba un número debajo.', 'PENDIENTE',
   now(), NULL, NULL),
  ('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000006',
   '40000000-0000-4000-8000-000000000023', '00000000-0000-4000-8000-000000000004',
   'Llevo una foto de mi perro detrás de la funda, con el nombre Toby escrito en el dorso.', 'PENDIENTE',
   now() - interval '1 day', NULL, NULL),
  ('50000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000002', NULL,
   '40000000-0000-4000-8000-000000000016', '00000000-0000-4000-8000-000000000009',
   'Se leen mis iniciales D.M. por dentro del puente cuando despliego las gafas.', 'APROBADA',
   now() - interval '6 days', now() - interval '5 days', NULL),
  ('50000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000007',
   '40000000-0000-4000-8000-000000000017', '00000000-0000-4000-8000-000000000008',
   'Pinté una margarita de cinco pétalos en el interior de la tapa del estuche.', 'APROBADA',
   now() - interval '25 days', now() - interval '24 days', now() - interval '23 days'),
  ('50000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000008',
   '40000000-0000-4000-8000-000000000024', '00000000-0000-4000-8000-000000000009',
   'De mi anilla cuelga una ficha de madera cuadrada con una bicicleta pintada.', 'RECHAZADA',
   now() - interval '27 days', NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- Devoluciones de las últimas semanas: dan vida al panel de estadísticas
-- (objetos encontrados y entregados a su dueño unos días después).
INSERT INTO hallazgos (id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, fecha_encuentro, imagen, estado, creado_en)
SELECT id::uuid, entidad_id::uuid, zona_id::uuid, gestor_id::uuid,
       categoria, descripcion_publica, nota_privada, registro::date, imagen, 'ENTREGADO'::estado_hallazgo, registro
FROM (VALUES
  ('40000000-0000-4000-8000-000000000025', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Papelería',
   'Estuche de tela con cremallera olvidado en una mesa de la biblioteca.', 'Dentro hay un compás con la punta envuelta en papel de aluminio.',
   now() - interval '47 days', '/ejemplos/estuche.jpg'),
  ('40000000-0000-4000-8000-000000000026', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000002', 'Ropa',
   'Sudadera gris con capucha encontrada en las gradas del gimnasio.', 'Tiene un parche cosido en el codo izquierdo.',
   now() - interval '33 days', '/ejemplos/sudadera.jpg'),
  ('40000000-0000-4000-8000-000000000027', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000002', 'Llaves',
   'Llavero con tres llaves encontrado junto a la barra de la cafetería.', 'Una de las llaves es de buzón y lleva una pegatina amarilla.',
   now() - interval '19 days', '/ejemplos/llavero.jpg'),
  ('40000000-0000-4000-8000-000000000028', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000003', '00000000-0000-4000-8000-000000000002', 'Accesorios',
   'Gafas de sol de montura oscura olvidadas en el aula 3B.', 'La patilla derecha tiene una muesca hecha con un compás.',
   now() - interval '10 days', '/ejemplos/gafas.jpg'),
  ('40000000-0000-4000-8000-000000000033', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', 'Documentación',
   'Pasaporte dentro de una funda de plástico transparente, olvidado en la biblioteca.', 'Dentro de la funda hay una tarjeta de transporte con el nombre del titular.',
   now() - interval '24 days', '/ejemplos/pasaportes.jpg'),
  ('40000000-0000-4000-8000-000000000029', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000006', '00000000-0000-4000-8000-000000000003', 'Accesorios',
   'Toalla azul olvidada en la grada de la piscina.', 'Lleva bordadas las iniciales L.S. en una esquina.',
   now() - interval '44 days', '/ejemplos/toalla.jpg'),
  ('40000000-0000-4000-8000-000000000030', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000004', '00000000-0000-4000-8000-000000000003', 'Accesorios',
   'Botella térmica negra junto a la cinta de correr.', 'Tiene una abolladura en la base y una goma azul en el asa.',
   now() - interval '30 days', '/ejemplos/botella.jpg'),
  ('40000000-0000-4000-8000-000000000031', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000005', '00000000-0000-4000-8000-000000000003', 'Llaves',
   'Llave de taquilla con pulsera de goma encontrada en los vestuarios.', 'El número grabado en la pulsera es el 113.',
   now() - interval '15 days', '/ejemplos/llavero.jpg'),
  ('40000000-0000-4000-8000-000000000032', '10000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000008', '00000000-0000-4000-8000-000000000003', 'Electrónica',
   'Auriculares inalámbricos en su estuche, olvidados en recepción.', 'El estuche tiene una pegatina con un rayo.',
   now() - interval '5 days', '/ejemplos/auriculares.jpg')
) AS objetos(id, entidad_id, zona_id, gestor_id, categoria, descripcion_publica, nota_privada, registro, imagen)
ON CONFLICT (id) DO NOTHING;

INSERT INTO reclamaciones (id, entidad_id, perdida_id, hallazgo_id, usuario_id, respuesta_verificacion, estado, creado_en, fecha_aprobacion, fecha_entrega)
SELECT id::uuid, entidad_id::uuid, NULL, hallazgo_id::uuid, usuario_id::uuid, respuesta, 'APROBADA'::estado_reclamacion,
       now() - make_interval(days => creada), now() - make_interval(days => aprobada), now() - make_interval(days => entregada)
FROM (VALUES
  ('50000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000025', '00000000-0000-4000-8000-000000000006',
   'Guardo el compás envuelto en papel de aluminio para no pincharme.', 46, 46, 45),
  ('50000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000026', '00000000-0000-4000-8000-000000000007',
   'Mi abuela le cosió un parche en el codo izquierdo.', 32, 31, 31),
  ('50000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000027', '00000000-0000-4000-8000-000000000004',
   'La llave del buzón tiene una pegatina amarilla.', 18, 18, 17),
  ('50000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000028', '00000000-0000-4000-8000-000000000006',
   'Les hice una muesca en la patilla derecha con el compás.', 9, 8, 7),
  ('50000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000033', '00000000-0000-4000-8000-000000000007',
   'En la funda guardo también mi tarjeta de transporte.', 23, 23, 22),
  ('50000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000029', '00000000-0000-4000-8000-000000000008',
   'Tiene mis iniciales L.S. bordadas en una esquina.', 43, 43, 42),
  ('50000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000030', '00000000-0000-4000-8000-000000000009',
   'Está abollada por debajo y le puse una goma azul en el asa.', 29, 28, 27),
  ('50000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000031', '00000000-0000-4000-8000-000000000005',
   'Es la de la taquilla 113.', 14, 14, 13),
  ('50000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000032', '00000000-0000-4000-8000-000000000006',
   'En el estuche llevo una pegatina con un rayo.', 4, 3, 2)
) AS datos(id, entidad_id, hallazgo_id, usuario_id, respuesta, creada, aprobada, entregada)
ON CONFLICT (id) DO NOTHING;

-- Las bases que ya tenían el seed antiguo mostraban la botella con la foto del balón.
UPDATE hallazgos SET imagen = '/ejemplos/botella.jpg'
 WHERE id = '40000000-0000-4000-8000-000000000003' AND imagen = '/ejemplos/balon.jpg';

COMMIT;
