import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  compilarRuta,
  destinoSeguro,
  encontrarRuta,
  resolverGuardia,
  Router,
  rutaInicio,
} from '../src/core/router';
import type { Ruta } from '../src/core/router';
import type { Rol } from '../src/types/entities';
import { esperar } from './helpers';

function vistaTexto(texto: string) {
  return (): HTMLElement => Object.assign(document.createElement('p'), { textContent: texto });
}

describe('compilarRuta / encontrarRuta', () => {
  it('reconoce rutas estáticas, con barra final y con parámetros', () => {
    expect(compilarRuta('/perdidas').regex.test('/perdidas')).toBe(true);
    expect(compilarRuta('/perdidas').regex.test('/perdidas/')).toBe(true);
    expect(compilarRuta('/perdidas').regex.test('/perdidas/1')).toBe(false);
    expect(compilarRuta('/').regex.test('/')).toBe(true);

    const rutas: Ruta[] = [{ ruta: '/perdidas' }, { ruta: '/gestor/reclamaciones/:id' }];
    expect(encontrarRuta(rutas, '/gestor/reclamaciones/abc%20d')).toEqual({
      ruta: rutas[1],
      params: { id: 'abc d' },
    });
    expect(encontrarRuta(rutas, '/no-existe')).toBeNull();
  });
});

describe('resolverGuardia', () => {
  const privada: Ruta = { ruta: '/perdidas', roles: ['CLIENTE'] };

  it('manda al login (con next) si no hay sesión', () => {
    expect(resolverGuardia(privada, null, '/perdidas')).toEqual({ permitido: false, destino: '/login?next=%2Fperdidas' });
  });

  it('devuelve 403 si el rol no está permitido', () => {
    expect(resolverGuardia(privada, 'GESTOR')).toEqual({ permitido: false, destino: '/403' });
  });

  it('permite el paso al rol correcto y a las rutas públicas', () => {
    expect(resolverGuardia(privada, 'CLIENTE')).toEqual({ permitido: true });
    expect(resolverGuardia({ ruta: '/403' }, null)).toEqual({ permitido: true });
  });

  it('saca de login/registro a quien ya tiene sesión', () => {
    expect(resolverGuardia({ ruta: '/login', soloInvitados: true }, 'GESTOR')).toEqual({
      permitido: false,
      destino: '/gestor/reclamaciones',
    });
  });

  it('aplica redirecciones según el rol', () => {
    const raiz: Ruta = { ruta: '/', redirigir: rutaInicio };
    expect(resolverGuardia(raiz, 'CLIENTE')).toEqual({ permitido: false, destino: '/entidades' });
    expect(resolverGuardia(raiz, 'SUPERADMIN')).toEqual({ permitido: false, destino: '/admin' });
    expect(resolverGuardia(raiz, null)).toEqual({ permitido: false, destino: '/login' });
  });
});

describe('destinoSeguro', () => {
  it('solo acepta rutas internas', () => {
    expect(destinoSeguro('/perdidas')).toBe('/perdidas');
    expect(destinoSeguro('//evil.com')).toBeNull();
    expect(destinoSeguro('https://evil.com')).toBeNull();
    expect(destinoSeguro(null)).toBeNull();
  });
});

describe('Router', () => {
  let contenedor: HTMLElement;
  let rol: Rol | null;
  let router: Router;

  const rutas: Ruta[] = [
    { ruta: '/', redirigir: rutaInicio },
    { ruta: '/login', vista: vistaTexto('login'), soloInvitados: true, titulo: 'Login' },
    { ruta: '/perdidas', vista: vistaTexto('perdidas'), roles: ['CLIENTE'], titulo: 'Pérdidas' },
    { ruta: '/perdidas/:id', vista: (ctx) => vistaTexto(`detalle ${ctx.params.id}`)(), roles: ['CLIENTE'] },
    { ruta: '/gestor/reclamaciones', vista: vistaTexto('panel'), roles: ['GESTOR'] },
    { ruta: '/403', vista: vistaTexto('prohibido') },
    {
      ruta: '/rompe',
      vista: () => {
        throw new Error('fallo');
      },
    },
  ];

  beforeEach(() => {
    contenedor = document.createElement('main');
    document.body.replaceChildren(contenedor);
    rol = null;
    router = new Router(contenedor, rutas, {
      obtenerRol: () => rol,
      noEncontrada: vistaTexto('404'),
      vistaError: (e) => vistaTexto(`error: ${(e as Error).message}`)(),
      tituloBase: 'App',
    });
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => router.detener());

  it('redirige "/" al login sin sesión y al panel con sesión de gestor', async () => {
    await router.iniciar();
    expect(window.location.pathname).toBe('/login');
    expect(contenedor.textContent).toBe('login');
    expect(document.title).toBe('Login · App');

    rol = 'GESTOR';
    await router.navegar('/');
    expect(window.location.pathname).toBe('/gestor/reclamaciones');
    expect(contenedor.textContent).toBe('panel');
  });

  it('protege las rutas por rol', async () => {
    await router.navegar('/perdidas');
    expect(window.location.pathname + window.location.search).toBe('/login?next=%2Fperdidas');

    rol = 'GESTOR';
    await router.navegar('/perdidas');
    expect(window.location.pathname).toBe('/403');
    expect(contenedor.textContent).toBe('prohibido');
  });

  it('pasa los parámetros a la vista y muestra 404 en rutas desconocidas', async () => {
    rol = 'CLIENTE';
    await router.navegar('/perdidas/42');
    expect(contenedor.textContent).toBe('detalle 42');

    await router.navegar('/no/existe');
    expect(contenedor.textContent).toBe('404');
  });

  it('muestra la vista de error si la vista falla', async () => {
    await router.navegar('/rompe');
    expect(contenedor.textContent).toBe('error: fallo');
  });

  it('intercepta los clics en enlaces internos sin recargar', async () => {
    rol = 'CLIENTE';
    await router.iniciar();
    const enlace = Object.assign(document.createElement('a'), { href: '/perdidas/7', textContent: 'ir' });
    const externo = Object.assign(document.createElement('a'), { href: 'https://example.com/', textContent: 'fuera' });
    document.body.append(enlace, externo);

    const clic = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    enlace.dispatchEvent(clic);
    await esperar();
    expect(clic.defaultPrevented).toBe(true);
    expect(window.location.pathname).toBe('/perdidas/7');
    expect(contenedor.textContent).toBe('detalle 7');

    const clicExterno = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    externo.addEventListener('click', (e) => e.preventDefault());
    externo.dispatchEvent(clicExterno);
    expect(window.location.pathname).toBe('/perdidas/7');
  });

  it('vuelve a renderizar al usar el botón atrás (popstate)', async () => {
    rol = 'CLIENTE';
    await router.iniciar();
    await router.navegar('/perdidas/1');
    window.history.replaceState(null, '', '/perdidas');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await esperar();
    expect(contenedor.textContent).toBe('perdidas');
  });

  it('descarta un render lento si mientras tanto se navegó a otra ruta', async () => {
    let liberar: () => void = () => undefined;
    const lenta: Ruta = {
      ruta: '/lenta',
      vista: () =>
        new Promise<HTMLElement>((resolver) => {
          liberar = () => resolver(vistaTexto('lenta')());
        }),
    };
    const r = new Router(contenedor, [lenta, { ruta: '/rapida', vista: vistaTexto('rapida') }], {
      obtenerRol: () => null,
      noEncontrada: vistaTexto('404'),
    });
    const pendiente = r.navegar('/lenta');
    await r.navegar('/rapida');
    liberar();
    await pendiente;
    expect(contenedor.textContent).toBe('rapida');
  });
});
