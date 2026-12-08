// Fotos de pérdidas y hallazgos: se guardan, se devuelven y se validan.
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../../src/app.js';
import { crearUsuario, tokenPara } from '../helpers/api.js';
import { cerrarPool, limpiarTablas, prepararBaseTest } from '../helpers/testDb.js';

// JPEG mínimo válido en base64 (basta con que sea una data URL bien formada).
const FOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//2Q==';

let tokenAlumno: string;
let tokenConserje: string;

const perdidaBase = { categoria: 'Electrónica', descripcion: 'Portátil negro', zonas_posibles: ['Biblioteca'] };
const hallazgoBase = {
  categoria: 'Electrónica',
  descripcion_publica: 'Portátil negro',
  nota_privada: 'Pegatina roja',
  zona_encuentro: 'Biblioteca',
  fecha_encuentro: '2026-12-01',
};

beforeAll(async () => {
  await prepararBaseTest();
});

beforeEach(async () => {
  await limpiarTablas();
  const alumno = await crearUsuario('ALUMNO');
  tokenAlumno = tokenPara(alumno.id, 'ALUMNO');
  const conserje = await crearUsuario('CONSERJERIA');
  tokenConserje = tokenPara(conserje.id, 'CONSERJERIA');
});

afterAll(async () => {
  await cerrarPool();
});

describe('Fotos de las pérdidas', () => {
  it('guarda y devuelve la foto enviada como data URL', async () => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, imagen: FOTO });
    expect(res.status).toBe(201);
    expect(res.body.imagen).toBe(FOTO);
  });

  it('sin foto, la pérdida tiene imagen null', async () => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send(perdidaBase);
    expect(res.status).toBe(201);
    expect(res.body.imagen).toBeNull();
  });

  it('al editar sin enviar imagen se conserva; con null se elimina', async () => {
    const alta = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, imagen: FOTO });

    const sinCampo = await request(app)
      .patch(`/api/perdidas/${alta.body.id}`)
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, descripcion: 'Portátil negro con funda' });
    expect(sinCampo.body.imagen).toBe(FOTO);

    const quitada = await request(app)
      .patch(`/api/perdidas/${alta.body.id}`)
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, imagen: null });
    expect(quitada.body.imagen).toBeNull();
  });

  it('acepta la ruta de una foto de ejemplo', async () => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, imagen: '/ejemplos/portatil.jpg' });
    expect(res.status).toBe(201);
  });

  it.each([
    ['una URL externa', 'https://example.com/foto.jpg'],
    ['un tipo no permitido', 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='],
    ['texto que no es base64', 'data:image/png;base64,<script>'],
    ['una ruta fuera de /ejemplos', '/../../etc/passwd.jpg'],
  ])('rechaza %s (400)', async (_caso, imagen) => {
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, imagen });
    expect(res.status).toBe(400);
  });

  it('una petición demasiado grande devuelve 413 con un mensaje claro', async () => {
    const enorme = `data:image/jpeg;base64,${'A'.repeat(2_200_000)}`;
    const res = await request(app)
      .post('/api/perdidas')
      .set('Authorization', `Bearer ${tokenAlumno}`)
      .send({ ...perdidaBase, imagen: enorme });
    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/demasiado grande/);
  });
});

describe('Fotos de los hallazgos', () => {
  it('la foto aparece en la vista de conserjería y en la pública (sin la nota privada)', async () => {
    const alta = await request(app)
      .post('/api/hallazgos')
      .set('Authorization', `Bearer ${tokenConserje}`)
      .send({ ...hallazgoBase, imagen: FOTO });
    expect(alta.status).toBe(201);
    expect(alta.body.imagen).toBe(FOTO);

    const publico = await request(app)
      .get(`/api/hallazgos/${alta.body.id}`)
      .set('Authorization', `Bearer ${tokenAlumno}`);
    expect(publico.status).toBe(200);
    expect(publico.body.imagen).toBe(FOTO);
    expect(publico.body).not.toHaveProperty('nota_privada');
  });
});
