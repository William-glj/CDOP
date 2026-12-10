// Auditoría automática de accesibilidad (axe-core) sobre las pantallas
// principales de cada rol: WCAG 2.2 nivel AA. Si una pantalla introduce un
// problema (contraste, nombres accesibles, etiquetas, ARIA…), el test lo lista.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { entrarComoCliente, entrarComoGestor, entrarComoSuperadmin } from './helpers';

const NORMAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function auditar(page: Page, ruta: string): Promise<string[]> {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
  await expect(page.locator('h1').first()).toBeVisible();
  // Las vistas en tabla de los gráficos también se revisan.
  await page.evaluate(() => {
    document.querySelectorAll('details').forEach((detalle) => {
      detalle.open = true;
    });
  });
  const resultado = await new AxeBuilder({ page }).withTags(NORMAS).analyze();
  return resultado.violations.map(
    (v) => `${ruta} → ${v.id} (${v.impact ?? 'sin impacto'}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
  );
}

test.beforeEach(async ({ page }) => {
  // Sin animaciones de entrada: axe mide el contraste del estado final.
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('pantallas públicas sin problemas de accesibilidad', async ({ page }) => {
  const problemas = [...(await auditar(page, '/login')), ...(await auditar(page, '/registro'))];
  expect(problemas).toEqual([]);
});

test('pantallas del cliente sin problemas de accesibilidad', async ({ page }) => {
  await entrarComoCliente(page);
  const problemas: string[] = [];
  for (const ruta of ['/entidades', '/perdidas', '/hallazgos', '/reclamaciones']) {
    problemas.push(...(await auditar(page, ruta)));
  }
  expect(problemas).toEqual([]);
});

test('pantallas del gestor sin problemas de accesibilidad', async ({ page }) => {
  await entrarComoGestor(page);
  const problemas: string[] = [];
  for (const ruta of ['/gestor/reclamaciones', '/gestor/hallazgos', '/gestor/zonas', '/gestor/entidad', '/gestor/estadisticas']) {
    problemas.push(...(await auditar(page, ruta)));
  }
  expect(problemas).toEqual([]);
});

test('pantallas del superadmin sin problemas de accesibilidad', async ({ page }) => {
  await entrarComoSuperadmin(page);
  const problemas: string[] = [];
  for (const ruta of ['/admin', '/admin/supervision', '/admin/estadisticas']) {
    problemas.push(...(await auditar(page, ruta)));
  }
  expect(problemas).toEqual([]);
});
