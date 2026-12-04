// Punto de entrada: monta la estructura base, configura la API y arranca el router.
import './styles.css';
import { crearNavbar } from './components/navbar';
import { vista404, vistaError } from './components/paginas';
import { h, toast } from './components/ui';
import { configurarApi } from './core/apiClient';
import { Router } from './core/router';
import { rutas } from './core/rutas';
import { cerrarSesion, rolActual, suscribirse } from './core/state';

const raiz = document.querySelector<HTMLDivElement>('#app');
if (!raiz) throw new Error('No se encontró el contenedor #app');

const contenido = h('main', { id: 'contenido', class: 'mx-auto w-full max-w-6xl flex-1 px-4 py-8' });

const navbar = crearNavbar({
  alCerrarSesion: () => {
    cerrarSesion();
    void router.navegar('/login');
  },
});

const router = new Router(contenido, rutas, {
  obtenerRol: rolActual,
  noEncontrada: vista404,
  vistaError,
  alCambiar: (pathname) => navbar.actualizar(pathname),
  tituloBase: 'Objetos Perdidos',
});

configurarApi({
  alNoAutorizado: () => {
    cerrarSesion();
    toast('Tu sesión ha caducado. Vuelve a entrar.', 'aviso');
    void router.navegar(`/login?next=${encodeURIComponent(window.location.pathname)}`, { reemplazar: true });
  },
});

suscribirse(() => navbar.actualizar(window.location.pathname));

raiz.className = 'flex min-h-screen flex-col';
raiz.replaceChildren(
  navbar.elemento,
  contenido,
  h(
    'footer',
    { class: 'border-t border-slate-200 py-6 text-center text-xs text-slate-400' },
    'Objetos Perdidos · Plataforma multi-entidad de objetos perdidos',
  ),
);

void router.iniciar();
