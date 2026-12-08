// Punto de entrada: monta la estructura base, configura la API y arranca el router.
import './styles.css';
import { crearLayout } from './components/layout';
import { vista404, vistaError } from './components/paginas';
import { toast } from './components/ui';
import { configurarApi } from './core/apiClient';
import { Router } from './core/router';
import { rutas } from './core/rutas';
import { cerrarSesion, rolActual, suscribirse } from './core/state';

const raiz = document.querySelector<HTMLDivElement>('#app');
if (!raiz) throw new Error('No se encontró el contenedor #app');

const layout = crearLayout({
  alCerrarSesion: () => {
    cerrarSesion();
    void router.navegar('/login');
  },
});

const router = new Router(layout.contenido, rutas, {
  obtenerRol: rolActual,
  noEncontrada: vista404,
  vistaError,
  alCambiar: (pathname) => layout.actualizar(pathname),
  tituloBase: 'Conserjería Digital',
});

configurarApi({
  alNoAutorizado: () => {
    cerrarSesion();
    toast('Tu sesión ha caducado. Vuelve a entrar.', 'aviso');
    void router.navegar(`/login?next=${encodeURIComponent(window.location.pathname)}`, { reemplazar: true });
  },
});

suscribirse(() => layout.actualizar(window.location.pathname));

raiz.replaceChildren(layout.elemento);
layout.actualizar(window.location.pathname);
void router.iniciar();
