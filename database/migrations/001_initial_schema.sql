-- 001_initial_schema.sql
-- Esquema inicial de la base de datos: usuarios, perdidas, hallazgos y reclamaciones.

-- ============================================================================
-- Tipos enumerados
-- ============================================================================
CREATE TYPE rol_usuario AS ENUM ('ALUMNO', 'CONSERJERIA');
CREATE TYPE estado_perdida AS ENUM ('ABIERTA', 'RESUELTA', 'CERRADA');
CREATE TYPE estado_hallazgo AS ENUM ('EN_CUSTODIA', 'RESERVADO', 'ENTREGADO');
CREATE TYPE estado_reclamacion AS ENUM ('PENDIENTE', 'APROBADA', 'RECHAZADA');

-- ============================================================================
-- Usuarios
-- ============================================================================
CREATE TABLE usuarios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  google_id     TEXT UNIQUE,
  rol           rol_usuario NOT NULL DEFAULT 'ALUMNO',
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT usuarios_credencial_obligatoria
    CHECK (password_hash IS NOT NULL OR google_id IS NOT NULL)
);

-- ============================================================================
-- Pérdidas (objetos perdidos reportados por alumnos)
-- ============================================================================
CREATE TABLE perdidas (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alumno_id       UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria       TEXT NOT NULL,
  descripcion     TEXT NOT NULL,
  fecha_estimada  DATE,
  zonas_posibles  TEXT[] NOT NULL DEFAULT '{}',
  estado          estado_perdida NOT NULL DEFAULT 'ABIERTA',
  creado_en       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Hallazgos (objetos encontrados registrados por conserjería)
-- ============================================================================
CREATE TABLE hallazgos (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conserje_id         UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria           TEXT NOT NULL,
  descripcion_publica TEXT NOT NULL,
  nota_privada        TEXT NOT NULL,
  zona_encuentro      TEXT NOT NULL,
  fecha_encuentro     DATE NOT NULL,
  estado              estado_hallazgo NOT NULL DEFAULT 'EN_CUSTODIA',
  creado_en           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Reclamaciones (solicitud de un alumno para recuperar un hallazgo)
-- ============================================================================
CREATE TABLE reclamaciones (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  perdida_id              UUID NOT NULL REFERENCES perdidas(id) ON DELETE CASCADE,
  hallazgo_id             UUID NOT NULL REFERENCES hallazgos(id) ON DELETE CASCADE,
  alumno_id               UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  respuesta_verificacion  TEXT NOT NULL,
  estado                  estado_reclamacion NOT NULL DEFAULT 'PENDIENTE',
  fecha_aprobacion        TIMESTAMPTZ,
  fecha_entrega           TIMESTAMPTZ,
  creado_en               TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Índices
-- ============================================================================
CREATE INDEX idx_perdidas_alumno ON perdidas (alumno_id);
CREATE INDEX idx_perdidas_estado ON perdidas (estado);
CREATE INDEX idx_hallazgos_estado ON hallazgos (estado);
CREATE INDEX idx_hallazgos_conserje ON hallazgos (conserje_id);
CREATE INDEX idx_reclamaciones_perdida ON reclamaciones (perdida_id);
CREATE INDEX idx_reclamaciones_hallazgo ON reclamaciones (hallazgo_id);
CREATE INDEX idx_reclamaciones_alumno ON reclamaciones (alumno_id);

-- Un alumno no puede duplicar una reclamación sobre el mismo par pérdida/hallazgo.
CREATE UNIQUE INDEX idx_reclamaciones_unica ON reclamaciones (perdida_id, hallazgo_id);
