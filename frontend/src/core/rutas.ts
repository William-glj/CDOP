// Tabla de rutas de la SPA con sus guardias de rol.
import { vistaCatalogoHallazgos, vistaDetallePerdida } from '../alumno/coincidencias';
import { vistaMisPerdidas } from '../alumno/perdidas';
import { vistaMisReclamaciones } from '../alumno/reclamaciones';
import { vistaLogin } from '../auth/login';
import { vistaRegistro } from '../auth/registro';
import { vista403 } from '../components/paginas';
import { vistaDetalleReclamacion, vistaReclamacionesConserjeria } from '../conserjeria/devoluciones';
import { vistaHallazgosConserjeria } from '../conserjeria/hallazgos';
import { rutaInicio } from './router';
import type { Ruta } from './router';

export const rutas: Ruta[] = [
  { ruta: '/', redirigir: rutaInicio },
  { ruta: '/login', vista: vistaLogin, titulo: 'Iniciar sesión', soloInvitados: true },
  { ruta: '/registro', vista: vistaRegistro, titulo: 'Crear cuenta', soloInvitados: true },

  // Alumnado
  { ruta: '/perdidas', vista: vistaMisPerdidas, titulo: 'Mis pérdidas', roles: ['ALUMNO'] },
  { ruta: '/perdidas/:id', vista: vistaDetallePerdida, titulo: 'Detalle de pérdida', roles: ['ALUMNO'] },
  { ruta: '/hallazgos', vista: vistaCatalogoHallazgos, titulo: 'Objetos encontrados', roles: ['ALUMNO'] },
  { ruta: '/reclamaciones', vista: vistaMisReclamaciones, titulo: 'Mis reclamaciones', roles: ['ALUMNO'] },

  // Conserjería
  { ruta: '/conserjeria/reclamaciones', vista: vistaReclamacionesConserjeria, titulo: 'Reclamaciones', roles: ['CONSERJERIA'] },
  { ruta: '/conserjeria/reclamaciones/:id', vista: vistaDetalleReclamacion, titulo: 'Revisar reclamación', roles: ['CONSERJERIA'] },
  { ruta: '/conserjeria/hallazgos', vista: vistaHallazgosConserjeria, titulo: 'Hallazgos', roles: ['CONSERJERIA'] },

  { ruta: '/403', vista: vista403, titulo: 'Acceso denegado' },
];
