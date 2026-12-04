import { aUsuarioPublico } from '../dto/usuario.dto.js';
import type { UsuarioPublicoDTO } from '../dto/usuario.dto.js';
import * as usuariosRepo from '../auth/usuarios.repository.js';

/** Listado de usuarios (solo SUPERADMIN) para asignar/revocar gestores. */
export async function listarUsuarios(): Promise<UsuarioPublicoDTO[]> {
  const usuarios = await usuariosRepo.listar();
  return usuarios.map(aUsuarioPublico);
}
