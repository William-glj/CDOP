import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const GESTOR = { email: 'gestor@instituto.demo', password: 'Password123!' };
export const CLIENTE = { email: 'cliente@demo.com', password: 'Password123!' };
export const SUPERADMIN = { email: 'superadmin@demo.com', password: 'Password123!' };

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
  await elegirEntidad(page, 'Instituto Demo');
  await expect(page.getByTestId('usuario-nombre')).toHaveText(nombre);
  return { email, nombre };
}
