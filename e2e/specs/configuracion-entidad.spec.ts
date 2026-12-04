// Configuración multi-entidad: el SUPERADMIN crea una entidad y asigna un
// gestor (registrado al vuelo); luego un gestor crea una zona en su entidad.
import { expect, test } from '@playwright/test';
import { entrarComoSuperadmin, idUnico, iniciarSesion } from './helpers';

test('el superadmin crea una entidad y asigna un gestor', async ({ page, request }) => {
  const id = idUnico();

  // Registra un cliente nuevo por API para no tocar las cuentas fijas del seed.
  const registro = await request.post('http://localhost:4000/api/auth/registro', {
    data: { nombre: `Gestor E2E ${id}`, email: `gestor-${id}@e2e.test`, password: 'Password123!' },
  });
  expect(registro.status()).toBe(201);
  const { usuario } = (await registro.json()) as { usuario: { id: string } };

  await entrarComoSuperadmin(page);
  await page.getByTestId('nueva-entidad').click();
  const form = page.getByTestId('form-entidad');
  await form.getByLabel('Nombre').fill(`Entidad E2E ${id}`);
  await form.getByLabel('Tipo').fill('Instituto');
  await page.getByTestId('guardar-entidad').click();

  const tarjeta = page.getByTestId('tarjeta-entidad-admin').filter({ hasText: id });
  await expect(tarjeta).toBeVisible();

  await tarjeta.getByRole('button', { name: 'Gestionar gestores' }).click();
  await tarjeta.getByLabel('Asignar gestor').selectOption(usuario.id);
  await tarjeta.getByRole('button', { name: 'Asignar', exact: true }).click();

  // Tras asignar, la lista se recarga: reabrimos la sección para verificar.
  const actualizada = page.getByTestId('tarjeta-entidad-admin').filter({ hasText: id });
  await actualizada.getByRole('button', { name: 'Gestionar gestores' }).click();
  await expect(actualizada).toContainText(`gestor-${id}@e2e.test`);
});

test('el gestor de una entidad puede crear zonas', async ({ page }) => {
  await iniciarSesion(page, 'gestor@instituto.demo', 'Password123!');
  await expect(page).toHaveURL(/\/gestor\/reclamaciones/);
  await page.getByRole('link', { name: 'Zonas', exact: true }).click();

  await page.getByTestId('nueva-zona').click();
  const form = page.getByTestId('form-zona');
  await form.getByLabel('Nombre').fill('Laboratorio E2E');
  await page.getByTestId('guardar-zona').click();

  await expect(page.getByTestId('tarjeta-zona').filter({ hasText: 'Laboratorio E2E' })).toBeVisible();
});
