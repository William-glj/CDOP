-- 002_usuarios_entidades.sql
-- Membresía múltiple (N:M) entre CLIENTES y entidades.
-- Sustituye el acceso global del CLIENTE: un cliente solo puede ver y operar
-- en las entidades a las que está vinculado mediante esta tabla.

CREATE TABLE usuarios_entidades (
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  entidad_id UUID NOT NULL REFERENCES entidades(id) ON DELETE CASCADE,
  creado_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (usuario_id, entidad_id)
);

-- Búsqueda inversa (clientes de una entidad). El índice del PK ya cubre
-- las búsquedas por (usuario_id, entidad_id) y por usuario_id.
CREATE INDEX idx_usuarios_entidades_entidad ON usuarios_entidades (entidad_id);
