// Alta en un centro con su código de invitación: el gestor comparte el código
// (QR del cartel) y un cliente recién registrado se une abriendo el enlace.
import { expect, test } from '@playwright/test';
import { entrarComoGestor, idUnico } from './helpers';

test('un cliente nuevo se une a un centro abriendo el enlace del QR', async ({ page, request }) => {
  await entrarComoGestor(page);
  await page.goto('/gestor/entidad');
  const codigo = (await page.getByTestId('codigo-invitacion').textContent())?.trim() ?? '';
  expect(codigo).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
  await expect(page.getByTestId('codigo-qr').first()).toBeVisible();

  // El cartel imprimible muestra el mismo código.
  await page.getByTestId('ver-cartel').click();
  await expect(page.getByTestId('cartel-codigo')).toHaveText(codigo);
  await page.getByTestId('cerrar-sesion').click();

  // Cuenta nueva: todavía no pertenece a ningún centro.
  const email = `qr-${idUnico()}@test.com`;
  const registro = await request.post('http://localhost:4000/api/auth/registro', {
    data: { nombre: 'Alumna QR', email, password: 'Password123!' },
  });
  expect(registro.status()).toBe(201);

  // Escanear el QR sin sesión lleva al login con el aviso y, al entrar, se une.
  await page.goto(`/unirse/${codigo.toLowerCase()}`);
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(page.getByTestId('aviso-invitacion')).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill('Password123!');
  await page.getByTestId('boton-entrar').click();

  await expect(page).toHaveURL(/\/hallazgos$/);
  await expect(page.getByTestId('usuario-nombre')).toHaveText('Alumna QR');
  await page.goto('/entidades');
  await expect(page.getByTestId('tarjeta-entidad').filter({ hasText: 'Instituto Demo' })).toBeVisible();
});

test('un código erróneo muestra el error junto al campo', async ({ page, request }) => {
  const email = `qr-${idUnico()}@test.com`;
  await request.post('http://localhost:4000/api/auth/registro', {
    data: { nombre: 'Sin Centro', email, password: 'Password123!' },
  });
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill('Password123!');
  await page.getByTestId('boton-entrar').click();

  await expect(page).toHaveURL(/\/entidades/);
  await expect(page.getByTestId('vacio')).toBeVisible();
  await page.getByTestId('campo-codigo').fill('ZZZZ-ZZZZ');
  await page.getByTestId('boton-unirse').click();
  await expect(page.getByText('No hay ningún centro con ese código')).toBeVisible();
});
