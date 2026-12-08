import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const GESTOR = { email: 'gestor@instituto.demo', password: 'Password123!' };
export const CLIENTE = { email: 'cliente@demo.com', password: 'Password123!' };
export const SUPERADMIN = { email: 'superadmin@demo.com', password: 'Password123!' };

// Id fijo de la entidad "Instituto Demo" en database/seeds/demo.sql.
const ENTIDAD_INSTITUTO_ID = '10000000-0000-4000-8000-000000000001';
const API_URL = 'http://localhost:4000';

/** Sufijo único por ejecución para no chocar con datos de ejecuciones anteriores. */
export function idUnico(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export async function iniciarSesion(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByTestId('boton-entrar').click();
}

export async function entrarComoGestor(page: Page): Promise<void> {
  await iniciarSesion(page, GESTOR.email, GESTOR.password);
  await expect(page).toHaveURL(/\/gestor\/reclamaciones/);
}

export async function entrarComoSuperadmin(page: Page): Promise<void> {
  await iniciarSesion(page, SUPERADMIN.email, SUPERADMIN.password);
  await expect(page).toHaveURL(/\/admin/);
}

/** Selecciona una entidad en el selector del cliente. */
export async function elegirEntidad(page: Page, nombre: string): Promise<void> {
  const tarjeta = page.getByTestId('tarjeta-entidad').filter({ hasText: nombre });
  await tarjeta.getByRole('button').click();
  await expect(page).toHaveURL(/\/perdidas$/);
}

/** Entra como cliente (seed) y selecciona la entidad indicada. */
export async function entrarComoCliente(page: Page, entidad = 'Instituto Demo'): Promise<void> {
  await iniciarSesion(page, CLIENTE.email, CLIENTE.password);
  await expect(page).toHaveURL(/\/entidades/);
  await elegirEntidad(page, entidad);
}

/**
 * Vincula (por API, como SUPERADMIN) una cuenta de cliente recién creada a la
 * entidad "Instituto Demo", ya que el registro ya no da acceso a ninguna entidad.
 */
async function asignarClienteAEntidadDemo(page: Page, email: string): Promise<void> {
  await page.evaluate(
    async ({ email, entidadId, apiUrl }) => {
      const login = await fetch(`${apiUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'superadmin@demo.com', password: 'Password123!' }),
      });
      const { token } = (await login.json()) as { token: string };

      const usuarios = (await fetch(`${apiUrl}/api/usuarios`, {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => r.json())) as Array<{ id: string; email: string }>;
      const cliente = usuarios.find((u) => u.email === email);
      if (!cliente) throw new Error(`No se encontró al cliente ${email}`);

      const res = await fetch(`${apiUrl}/api/entidades/${entidadId}/clientes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ usuario_id: cliente.id }),
      });
      if (!res.ok) throw new Error(`No se pudo asignar la entidad (${res.status})`);
    },
    { email, entidadId: ENTIDAD_INSTITUTO_ID, apiUrl: API_URL },
  );
}

/** Registra un cliente nuevo desde la interfaz, elige entidad y deja la sesión iniciada. */
export async function registrarCliente(page: Page, sufijo = idUnico()): Promise<{ email: string; nombre: string }> {
  const nombre = `Cliente E2E ${sufijo}`;
  const email = `cliente-${sufijo}@e2e.test`;
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill(nombre);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('Password123!');
  await page.getByLabel('Repite la contraseña').fill('Password123!');
  await page.getByTestId('boton-registro').click();
  await expect(page).toHaveURL(/\/entidades/);
  // La cuenta nueva no tiene entidades: la vinculamos a "Instituto Demo".
  await asignarClienteAEntidadDemo(page, email);
  await page.reload();
  await elegirEntidad(page, 'Instituto Demo');
  await expect(page.getByTestId('usuario-nombre')).toHaveText(nombre);
  return { email, nombre };
}
