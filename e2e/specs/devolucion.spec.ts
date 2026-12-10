// Ciclo completo con dos sesiones a la vez (gestor y cliente):
// el gestor registra un hallazgo → el cliente reporta la pérdida, ve la coincidencia
// y la reclama → el gestor compara con la nota privada, aprueba y entrega →
// el cliente ve el caso resuelto.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { GESTOR, entrarComoCliente, entrarComoGestor, idUnico, registrarCliente } from './helpers';

const FOTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/foto-objeto.jpg');

test('devolución completa de un objeto perdido', async ({ browser }) => {
  const id = idUnico();
  const descripcionHallazgo = `Calculadora científica ${id}`;
  const notaPrivada = `Pegatina con el código ${id} en la tapa`;

  const contextoGestor = await browser.newContext();
  const contextoCliente = await browser.newContext();
  const gestor = await contextoGestor.newPage();
  const cliente = await contextoCliente.newPage();

  await test.step('el gestor registra el objeto encontrado', async () => {
    await entrarComoGestor(gestor);
    await gestor.getByRole('link', { name: 'Hallazgos', exact: true }).click();
    await gestor.getByTestId('nuevo-hallazgo').click();
    const form = gestor.getByTestId('form-hallazgo');
    await form.getByLabel('Categoría').selectOption('Electrónica');
    await form.getByLabel('Zona de encuentro').selectOption('Biblioteca');
    await form.getByLabel('Descripción pública').fill(descripcionHallazgo);
    await form.getByLabel(/Nota privada/).fill(notaPrivada);
    // La foto se reduce en el navegador antes de enviarse.
    await form.getByTestId('input-imagen').setInputFiles(FOTO);
    await expect(form.getByTestId('vista-previa-imagen')).toBeVisible();
    await gestor.getByTestId('guardar-hallazgo').click();

    const tarjeta = gestor.getByTestId('tarjeta-hallazgo-admin').filter({ hasText: id });
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta.getByTestId('nota-privada')).toContainText(notaPrivada);
    await expect(tarjeta.getByTestId('foto-objeto').locator('img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  });

  await test.step('el cliente reporta la pérdida y ve la coincidencia', async () => {
    await entrarComoCliente(cliente);
    await cliente.getByTestId('nueva-perdida').first().click();
    const form = cliente.getByTestId('form-perdida');
    await form.getByLabel('Categoría').selectOption('Electrónica');
    await form.getByLabel('Descripción').fill(`Calculadora científica ${id} de color gris`);
    await form.getByLabel('Zona donde pudo ser').selectOption('Biblioteca');
    await cliente.getByTestId('guardar-perdida').click();

    const tarjeta = cliente.getByTestId('tarjeta-perdida').filter({ hasText: id });
    await expect(tarjeta).toContainText('Abierta');
    await tarjeta.getByTestId('ver-perdida').click();

    const coincidencia = cliente.getByTestId('tarjeta-hallazgo').filter({ hasText: descripcionHallazgo });
    await expect(coincidencia).toBeVisible();
    await expect(coincidencia.getByTestId('afinidad')).toBeVisible();
    await expect(coincidencia.getByTestId('foto-objeto')).toBeVisible();
    await expect(cliente.getByText(notaPrivada)).toHaveCount(0);
  });

  await test.step('el cliente reclama el objeto con su prueba de propiedad', async () => {
    const coincidencia = cliente.getByTestId('tarjeta-hallazgo').filter({ hasText: descripcionHallazgo });
    await coincidencia.getByTestId('reclamar').click();
    await coincidencia.getByLabel('Prueba de propiedad').fill(`Tiene una pegatina con el código ${id} en la tapa`);
    await coincidencia.getByTestId('enviar-reclamacion').click();

    await expect(cliente).toHaveURL('/reclamaciones');
    const reclamacion = cliente.getByTestId('tarjeta-reclamacion').filter({ hasText: id });
    await expect(reclamacion).toContainText('Pendiente');
  });

  await test.step('el gestor compara con la nota privada y aprueba', async () => {
    await gestor.getByRole('link', { name: 'Reclamaciones', exact: true }).click();
    const fila = gestor.getByTestId('fila-reclamacion').filter({ hasText: id });
    await fila.getByTestId('revisar').click();

    await expect(gestor.getByTestId('nota-privada')).toHaveText(notaPrivada);
    await expect(gestor.getByTestId('respuesta-cliente')).toContainText(id);
    // La barra combina la nota privada (100% cubierta) con los puntos de compatibilidad del objeto.
    await expect(gestor.getByTestId('similitud')).toContainText('Coincidencia por nota privada: 100%');
    await expect(gestor.getByTestId('similitud')).toContainText('Puntos de compatibilidad del objeto');
    await expect(gestor.getByTestId('nombre-reclamante')).toContainText('Cliente Demo');

    await gestor.getByTestId('aprobar').click();
    await gestor.getByTestId('aprobar').click(); // segundo clic = confirmar
    await expect(gestor.getByTestId('entregar')).toBeVisible();
  });

  await test.step('el cliente ve la reclamación aprobada', async () => {
    await cliente.reload();
    const reclamacion = cliente.getByTestId('tarjeta-reclamacion').filter({ hasText: id });
    await expect(reclamacion).toContainText('Aprobada');
    await expect(reclamacion.getByTestId('mensaje-estado')).toContainText('recoger');
  });

  await test.step('el gestor confirma la entrega física', async () => {
    await gestor.getByTestId('entregar').click();
    await gestor.getByTestId('entregar').click();
    await expect(gestor.getByTestId('acciones-reclamacion')).toContainText('Objeto entregado');
    await gestor.goto('/gestor/hallazgos');
    await gestor.getByRole('tab', { name: 'Entregados' }).click();
    await expect(gestor.getByTestId('tarjeta-hallazgo-admin').filter({ hasText: id })).toContainText('Entregado');
  });

  await test.step('el caso queda resuelto para el cliente', async () => {
    await cliente.reload();
    await expect(cliente.getByTestId('tarjeta-reclamacion').filter({ hasText: id }).getByTestId('mensaje-estado')).toContainText('Recogido');
    await cliente.getByRole('link', { name: 'Mis pérdidas', exact: true }).click();
    await expect(cliente.getByTestId('tarjeta-perdida').filter({ hasText: id })).toContainText('Resuelta');
  });

  await contextoGestor.close();
  await contextoCliente.close();
});

test('un cliente no puede reclamar dos veces el mismo objeto', async ({ page, request }) => {
  const id = idUnico();
  // El gestor registra un hallazgo propio de este test directamente por la API.
  const login = await request.post('http://localhost:4000/api/auth/login', { data: GESTOR });
  const { token } = (await login.json()) as { token: string };

  const zonasRes = await request.get('http://localhost:4000/api/zonas', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const zonas = (await zonasRes.json()) as Array<{ id: string }>;
  const zonaId = zonas[0].id;

  const alta = await request.post('http://localhost:4000/api/hallazgos', {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      categoria: 'Llaves',
      descripcion_publica: `Llavero azul ${id}`,
      nota_privada: 'Tres llaves y una tarjeta del gimnasio',
      zona_id: zonaId,
      fecha_encuentro: new Date().toISOString().slice(0, 10),
    },
  });
  expect(alta.status()).toBe(201);

  await registrarCliente(page);
  await page.getByTestId('nueva-perdida').first().click();
  const form = page.getByTestId('form-perdida');
  await form.getByLabel('Categoría').selectOption('Llaves');
  await form.getByLabel('Descripción').fill(`Llavero azul ${id} con tres llaves`);
  await form.getByLabel('Zona donde pudo ser').selectOption('Biblioteca');
  await page.getByTestId('guardar-perdida').click();
  await page.getByTestId('tarjeta-perdida').filter({ hasText: id }).getByTestId('ver-perdida').click();

  const coincidencia = page.getByTestId('tarjeta-hallazgo').filter({ hasText: `Llavero azul ${id}` });
  await coincidencia.getByTestId('reclamar').click();
  await coincidencia.getByLabel('Prueba de propiedad').fill('Una de las llaves es del gimnasio');
  await coincidencia.getByTestId('enviar-reclamacion').click();
  await expect(page).toHaveURL('/reclamaciones');

  await page.goBack();
  await expect(coincidencia).toContainText('Ya has enviado una reclamación');
  await expect(coincidencia.getByTestId('reclamar')).toHaveCount(0);
});
