// Ciclo completo con dos sesiones a la vez (alumno y conserjería):
// conserjería registra un hallazgo → el alumno reporta la pérdida, ve la coincidencia
// y la reclama → conserjería compara con la nota privada, aprueba y entrega →
// el alumno ve el caso resuelto.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { CONSERJE, entrarComoConserje, idUnico, registrarAlumno } from './helpers';

const FOTO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../fixtures/foto-objeto.jpg');

test('devolución completa de un objeto perdido', async ({ browser }) => {
  const id = idUnico();
  const descripcionHallazgo = `Calculadora científica ${id}`;
  const notaPrivada = `Pegatina con el código ${id} en la tapa`;

  const contextoConserje = await browser.newContext();
  const contextoAlumno = await browser.newContext();
  const conserje = await contextoConserje.newPage();
  const alumno = await contextoAlumno.newPage();

  await test.step('conserjería registra el objeto encontrado', async () => {
    await entrarComoConserje(conserje);
    await conserje.getByRole('link', { name: 'Hallazgos', exact: true }).click();
    await conserje.getByTestId('nuevo-hallazgo').click();
    const form = conserje.getByTestId('form-hallazgo');
    await form.getByLabel('Categoría').selectOption('Electrónica');
    await form.getByLabel('Zona de encuentro').selectOption('Gimnasio');
    await form.getByLabel('Descripción pública').fill(descripcionHallazgo);
    await form.getByLabel(/Nota privada/).fill(notaPrivada);
    // La foto se reduce en el navegador antes de enviarse.
    await form.getByTestId('input-imagen').setInputFiles(FOTO);
    await expect(form.getByTestId('vista-previa-imagen')).toBeVisible();
    await conserje.getByTestId('guardar-hallazgo').click();

    const tarjeta = conserje.getByTestId('tarjeta-hallazgo-admin').filter({ hasText: id });
    await expect(tarjeta).toBeVisible();
    await expect(tarjeta.getByTestId('nota-privada')).toContainText(notaPrivada);
    await expect(tarjeta.getByTestId('foto-objeto').locator('img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  });

  await test.step('el alumno reporta la pérdida y ve la coincidencia', async () => {
    await registrarAlumno(alumno);
    await alumno.getByTestId('nueva-perdida').first().click();
    const form = alumno.getByTestId('form-perdida');
    await form.getByLabel('Categoría').selectOption('Electrónica');
    await form.getByLabel('Descripción').fill(`Calculadora científica ${id} de color gris`);
    await form.getByLabel('Gimnasio').check();
    await alumno.getByTestId('guardar-perdida').click();

    const tarjeta = alumno.getByTestId('tarjeta-perdida').filter({ hasText: id });
    await expect(tarjeta).toContainText('Abierta');
    await tarjeta.getByTestId('ver-perdida').click();

    const coincidencia = alumno.getByTestId('tarjeta-hallazgo').filter({ hasText: descripcionHallazgo });
    await expect(coincidencia).toBeVisible();
    await expect(coincidencia.getByTestId('afinidad')).toBeVisible();
    await expect(coincidencia.getByTestId('foto-objeto')).toBeVisible();
    await expect(alumno.getByText(notaPrivada)).toHaveCount(0);
  });

  await test.step('el alumno reclama el objeto con su prueba de propiedad', async () => {
    const coincidencia = alumno.getByTestId('tarjeta-hallazgo').filter({ hasText: descripcionHallazgo });
    await coincidencia.getByTestId('reclamar').click();
    await coincidencia.getByLabel('Prueba de propiedad').fill(`Tiene una pegatina con el código ${id} en la tapa`);
    await coincidencia.getByTestId('enviar-reclamacion').click();

    await expect(alumno).toHaveURL('/reclamaciones');
    const reclamacion = alumno.getByTestId('tarjeta-reclamacion').filter({ hasText: id });
    await expect(reclamacion).toContainText('Pendiente');
  });

  await test.step('conserjería compara con la nota privada y aprueba', async () => {
    await conserje.getByRole('link', { name: 'Reclamaciones', exact: true }).click();
    const fila = conserje.getByTestId('fila-reclamacion').filter({ hasText: id });
    await fila.getByTestId('revisar').click();

    await expect(conserje.getByTestId('nota-privada')).toHaveText(notaPrivada);
    await expect(conserje.getByTestId('respuesta-alumno')).toContainText(id);
    await expect(conserje.getByTestId('similitud')).toContainText('100%');

    await conserje.getByTestId('aprobar').click();
    await conserje.getByTestId('aprobar').click(); // segundo clic = confirmar
    await expect(conserje.getByTestId('entregar')).toBeVisible();
  });

  await test.step('el alumno ve la reclamación aprobada', async () => {
    await alumno.reload();
    const reclamacion = alumno.getByTestId('tarjeta-reclamacion').filter({ hasText: id });
    await expect(reclamacion).toContainText('Aprobada');
    await expect(reclamacion.getByTestId('mensaje-estado')).toContainText('pasa por conserjería');
  });

  await test.step('conserjería confirma la entrega física', async () => {
    await conserje.getByTestId('entregar').click();
    await conserje.getByTestId('entregar').click();
    await expect(conserje.getByTestId('acciones-reclamacion')).toContainText('Objeto entregado');
    await conserje.goto('/conserjeria/hallazgos');
    await conserje.getByRole('tab', { name: 'Entregados' }).click();
    await expect(conserje.getByTestId('tarjeta-hallazgo-admin').filter({ hasText: id })).toContainText('Entregado');
  });

  await test.step('el caso queda resuelto para el alumno', async () => {
    await alumno.reload();
    await expect(alumno.getByTestId('tarjeta-reclamacion').filter({ hasText: id }).getByTestId('mensaje-estado')).toContainText('Recogido');
    await alumno.getByRole('link', { name: 'Mis pérdidas', exact: true }).click();
    await expect(alumno.getByTestId('tarjeta-perdida').filter({ hasText: id })).toContainText('Resuelta');
  });

  await contextoConserje.close();
  await contextoAlumno.close();
});

test('un alumno no puede reclamar dos veces el mismo objeto', async ({ page, request }) => {
  const id = idUnico();
  // Conserjería registra un hallazgo propio de este test directamente por la API.
  const login = await request.post('http://localhost:4000/api/auth/login', { data: CONSERJE });
  const { token } = (await login.json()) as { token: string };
  const alta = await request.post('http://localhost:4000/api/hallazgos', {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      categoria: 'Llaves',
      descripcion_publica: `Llavero azul ${id}`,
      nota_privada: 'Tres llaves y una tarjeta del gimnasio',
      zona_encuentro: 'Patio',
      fecha_encuentro: new Date().toISOString().slice(0, 10),
    },
  });
  expect(alta.status()).toBe(201);

  await registrarAlumno(page);
  await page.getByTestId('nueva-perdida').first().click();
  const form = page.getByTestId('form-perdida');
  await form.getByLabel('Categoría').selectOption('Llaves');
  await form.getByLabel('Descripción').fill(`Llavero azul ${id} con tres llaves`);
  await form.getByLabel('Patio').check();
  await page.getByTestId('guardar-perdida').click();
  await page.getByTestId('tarjeta-perdida').filter({ hasText: id }).getByTestId('ver-perdida').click();

  const coincidencia = page.getByTestId('tarjeta-hallazgo').filter({ hasText: `Llavero azul ${id}` });
  await coincidencia.getByTestId('reclamar').click();
  await coincidencia.getByLabel('Prueba de propiedad').fill('Una de las llaves es del gimnasio');
  await coincidencia.getByTestId('enviar-reclamacion').click();
  await expect(page).toHaveURL('/reclamaciones');

  await page.goBack();
  // Solo se comprueba la tarjeta de este hallazgo: la BD puede tener otros llaveros
  // de ejecuciones anteriores que sí son reclamables.
  const reclamada = page.getByTestId('tarjeta-hallazgo').filter({ hasText: `Llavero azul ${id}` });
  await expect(reclamada).toContainText('Ya has enviado una reclamación');
  await expect(reclamada.getByTestId('reclamar')).toHaveCount(0);
});
