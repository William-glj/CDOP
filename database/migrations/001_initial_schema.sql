-- 001_initial_schema.sql
-- Esquema inicial multi-entidad (multi-tenant) con 3 roles:
-- SUPERADMIN (global), GESTOR (scoped a una entidad) y CLIENTE (usuario final).

-- ============================================================================
-- Tipos enumerados
-- ============================================================================
CREATE TYPE rol_usuario AS ENUM ('SUPERADMIN', 'GESTOR', 'CLIENTE');
CREATE TYPE estado_perdida AS ENUM ('ABIERTA', 'RESUELTA', 'CERRADA');
CREATE TYPE estado_hallazgo AS ENUM ('EN_CUSTODIA', 'RESERVADO', 'ENTREGADO');
CREATE TYPE estado_reclamacion AS ENUM ('PENDIENTE', 'APROBADA', 'RECHAZADA');

-- ============================================================================
-- Entidades (organizaciones que usan la plataforma: institutos, gimnasios...)
-- ============================================================================
CREATE TABLE entidades (
  id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre    TEXT NOT NULL,
  tipo      TEXT NOT NULL,
  slug      TEXT NOT NULL UNIQUE,
  activa    BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Zonas (lugares de pérdida/encuentro dentro de una entidad)
-- ============================================================================
CREATE TABLE zonas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entidad_id  UUID NOT NULL REFERENCES entidades(id) ON DELETE CASCADE,
  nombre      TEXT NOT NULL,
  descripcion TEXT,
  activa      BOOLEAN NOT NULL DEFAULT TRUE,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT zonas_unica_por_entidad UNIQUE (entidad_id, nombre)
);

-- ============================================================================
-- Usuarios
-- ============================================================================
CREATE TABLE usuarios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre        TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  google_id     TEXT UNIQUE,
  rol           rol_usuario NOT NULL DEFAULT 'CLIENTE',
  entidad_id    UUID REFERENCES entidades(id) ON DELETE SET NULL,
  creado_en     TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT usuarios_credencial_obligatoria
    CHECK (password_hash IS NOT NULL OR google_id IS NOT NULL),
  -- Un GESTOR debe pertenecer a una entidad; SUPERADMIN y CLIENTE pueden ser globales.
  CONSTRAINT usuarios_gestor_requiere_entidad
    CHECK (rol <> 'GESTOR' OR entidad_id IS NOT NULL)
);

-- ============================================================================
-- Pérdidas (objetos perdidos reportados por clientes)
-- ============================================================================
CREATE TABLE perdidas (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entidad_id     UUID NOT NULL REFERENCES entidades(id) ON DELETE CASCADE,
  zona_id        UUID REFERENCES zonas(id) ON DELETE SET NULL,
  usuario_id     UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria      TEXT NOT NULL,
  descripcion    TEXT NOT NULL,
  fecha_estimada DATE,
  estado         estado_perdida NOT NULL DEFAULT 'ABIERTA',
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Hallazgos (objetos encontrados registrados por gestores)
-- ============================================================================
CREATE TABLE hallazgos (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entidad_id          UUID NOT NULL REFERENCES entidades(id) ON DELETE CASCADE,
  zona_id             UUID REFERENCES zonas(id) ON DELETE SET NULL,
  gestor_id           UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria           TEXT NOT NULL,
  descripcion_publica TEXT NOT NULL,
  nota_privada        TEXT NOT NULL,
  fecha_encuentro     DATE NOT NULL,
  estado              estado_hallazgo NOT NULL DEFAULT 'EN_CUSTODIA',
  creado_en           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Reclamaciones (solicitud de un cliente para recuperar un hallazgo)
-- ============================================================================
CREATE TABLE reclamaciones (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entidad_id              UUID NOT NULL REFERENCES entidades(id) ON DELETE CASCADE,
  perdida_id              UUID REFERENCES perdidas(id) ON DELETE SET NULL,
  hallazgo_id             UUID NOT NULL REFERENCES hallazgos(id) ON DELETE CASCADE,
  usuario_id              UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  respuesta_verificacion  TEXT NOT NULL,
  estado                  estado_reclamacion NOT NULL DEFAULT 'PENDIENTE',
  fecha_aprobacion        TIMESTAMPTZ,
  fecha_entrega           TIMESTAMPTZ,
  creado_en               TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Índices
-- ============================================================================
CREATE INDEX idx_entidades_activa ON entidades (activa);
CREATE INDEX idx_zonas_entidad ON zonas (entidad_id);
CREATE INDEX idx_usuarios_entidad ON usuarios (entidad_id);
CREATE INDEX idx_usuarios_rol ON usuarios (rol);

CREATE INDEX idx_perdidas_usuario ON perdidas (usuario_id);
CREATE INDEX idx_perdidas_entidad ON perdidas (entidad_id);
CREATE INDEX idx_perdidas_zona ON perdidas (zona_id);
CREATE INDEX idx_perdidas_estado ON perdidas (estado);

CREATE INDEX idx_hallazgos_estado ON hallazgos (estado);
CREATE INDEX idx_hallazgos_entidad ON hallazgos (entidad_id);
CREATE INDEX idx_hallazgos_zona ON hallazgos (zona_id);
CREATE INDEX idx_hallazgos_gestor ON hallazgos (gestor_id);

CREATE INDEX idx_reclamaciones_entidad ON reclamaciones (entidad_id);
CREATE INDEX idx_reclamaciones_perdida ON reclamaciones (perdida_id);
CREATE INDEX idx_reclamaciones_hallazgo ON reclamaciones (hallazgo_id);
CREATE INDEX idx_reclamaciones_usuario ON reclamaciones (usuario_id);

-- Un cliente no puede duplicar una reclamación sobre el mismo hallazgo.
CREATE UNIQUE INDEX idx_reclamaciones_unica ON reclamaciones (usuario_id, hallazgo_id);
