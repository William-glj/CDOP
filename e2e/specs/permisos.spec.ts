// Protección de rutas por rol, autenticación y privacidad de la nota privada.
import { expect, test } from '@playwright/test';
import { entrarComoCliente, entrarComoGestor, entrarComoSuperadmin, iniciarSesion, registrarCliente } from './helpers';

test.describe('Rutas protegidas sin sesión', () => {
  for (const ruta of ['/perdidas', '/reclamaciones', '/gestor/reclamaciones', '/gestor/hallazgos', '/admin']) {
    test(`${ruta} redirige al login`, async ({ page }) => {
      await page.goto(ruta);
      await expect(page).toHaveURL(`/login?next=${encodeURIComponent(ruta)}`);
      await expect(page.getByTestId('form-login')).toBeVisible();
    });
  }

  test('tras iniciar sesión vuelve a la página que se pedía', async ({ page }) => {
    await page.goto('/gestor/hallazgos');
    await page.getByLabel('Email').fill('gestor@instituto.demo');
    await page.getByLabel('Contraseña').fill('Password123!');
    await page.getByTestId('boton-entrar').click();
    await expect(page).toHaveURL('/gestor/hallazgos');
  });

  test('una ruta inexistente muestra 404', async ({ page }) => {
    await page.goto('/esto/no/existe');
    await expect(page.getByTestId('pagina-404')).toBeVisible();
  });
});

test.describe('Autenticación', () => {
  test('el login con contraseña incorrecta muestra un error y no entra', async ({ page }) => {
    await iniciarSesion(page, 'gestor@instituto.demo', 'contraseña-mala');
    await expect(page.getByTestId('error-login')).toContainText('Credenciales inválidas');
    await expect(page).toHaveURL(/\/login/);
  });

  test('el formulario valida en cliente antes de llamar a la API', async ({ page }) => {
    let peticiones = 0;
    page.on('request', (req) => {
      if (req.url().includes('/api/auth/registro')) peticiones += 1;
    });
    await page.goto('/registro');
    await page.getByLabel('Email').fill('no-es-email');
    await page.getByTestId('boton-registro').click();
    await expect(page.locator('#error-email')).toHaveText('El email no tiene un formato válido');
    await expect(page.locator('#error-password')).toContainText('al menos 8');
    expect(peticiones).toBe(0);
  });

  test('el registro crea siempre una cuenta de cliente', async ({ page }) => {
    await registrarCliente(page);
    await expect(page.getByRole('navigation', { name: 'Principal' })).toContainText('Mis pérdidas');
    await expect(page.getByRole('navigation', { name: 'Principal' })).not.toContainText('Hallazgos');
  });

  test('cerrar sesión vuelve al login y bloquea las rutas privadas', async ({ page }) => {
    await registrarCliente(page);
    await page.getByTestId('cerrar-sesion').click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/perdidas');
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});

test.describe('Control de acceso por rol', () => {
  test('un cliente no puede entrar en las páginas del gestor', async ({ page }) => {
    await registrarCliente(page);
    await page.goto('/gestor/reclamaciones');
    await expect(page).toHaveURL('/403');
    await expect(page.getByTestId('pagina-403')).toBeVisible();
  });

  test('un cliente no puede entrar en el panel del superadmin', async ({ page }) => {
    await registrarCliente(page);
    await page.goto('/admin');
    await expect(page).toHaveURL('/403');
  });

  test('un gestor no puede entrar en las páginas del cliente', async ({ page }) => {
    await entrarComoGestor(page);
    await page.goto('/perdidas');
    await expect(page).toHaveURL('/403');
  });

  test('un gestor no puede entrar en el panel del superadmin', async ({ page }) => {
    await entrarComoGestor(page);
    await page.goto('/admin');
    await expect(page).toHaveURL('/403');
  });

  test('el superadmin no puede entrar en las páginas del cliente', async ({ page }) => {
    await entrarComoSuperadmin(page);
    await page.goto('/perdidas');
    await expect(page).toHaveURL('/403');
  });

  test('la API rechaza (403) a un cliente aunque llame directamente al endpoint admin', async ({ page }) => {
    await registrarCliente(page);
    const estado = await page.evaluate(async () => {
      const sesion = JSON.parse(localStorage.getItem('cdop.sesion') ?? '{}') as { token?: string };
      const r = await fetch('http://localhost:4000/api/hallazgos/admin', {
        headers: { Authorization: `Bearer ${sesion.token ?? ''}` },
      });
      return r.status;
    });
    expect(estado).toBe(403);
  });

  test('el cliente nunca recibe la nota privada de los hallazgos', async ({ page }) => {
    await entrarComoCliente(page);
    const respuesta = page.waitForResponse((r) => /\/api\/hallazgos$/.test(r.url()) && r.request().method() === 'GET');
    await page.getByRole('link', { name: 'Objetos encontrados', exact: true }).click();
    const cuerpo = await (await respuesta).text();
    expect(cuerpo).not.toContain('nota_privada');
    // El seed tiene un hallazgo con esta nota: no debe aparecer en pantalla.
    await expect(page.getByText('Pegatina roja en la tapa')).toHaveCount(0);
  });
});

test('la navegación es SPA: los enlaces no recargan la página', async ({ page }) => {
  await entrarComoCliente(page);
  await page.evaluate(() => {
    (window as unknown as { marcaSpa: boolean }).marcaSpa = true;
  });
  await page.getByRole('link', { name: 'Objetos encontrados', exact: true }).click();
  await expect(page).toHaveURL('/hallazgos');
  await page.getByRole('link', { name: 'Mis reclamaciones', exact: true }).click();
  await expect(page).toHaveURL('/reclamaciones');
  await page.goBack();
  await expect(page).toHaveURL('/hallazgos');
  expect(await page.evaluate(() => (window as unknown as { marcaSpa?: boolean }).marcaSpa)).toBe(true);
});
