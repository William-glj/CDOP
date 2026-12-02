import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const CONSERJE = { email: 'conserje@demo.edu', password: 'Password123!' };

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

export async function entrarComoConserje(page: Page): Promise<void> {
  await iniciarSesion(page, CONSERJE.email, CONSERJE.password);
  await expect(page).toHaveURL(/\/conserjeria\/reclamaciones/);
}

/** Registra un alumno nuevo desde la interfaz y deja la sesión iniciada. */
export async function registrarAlumno(page: Page, sufijo = idUnico()): Promise<{ email: string; nombre: string }> {
  const nombre = `Alumno E2E ${sufijo}`;
  const email = `alumno-${sufijo}@e2e.test`;
  await page.goto('/registro');
  await page.getByLabel('Nombre completo').fill(nombre);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('Password123!');
  await page.getByLabel('Repite la contraseña').fill('Password123!');
  await page.getByTestId('boton-registro').click();
  await expect(page).toHaveURL(/\/perdidas$/);
  await expect(page.getByTestId('usuario-nombre')).toHaveText(nombre);
  return { email, nombre };
}
