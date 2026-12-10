// Tabla de rutas de la SPA con sus guardias de rol.
import { vistaSelectorEntidad } from '../cliente/entidades';
import { vistaCatalogoHallazgos, vistaDetallePerdida } from '../cliente/coincidencias';
import { vistaMisPerdidas } from '../cliente/perdidas';
import { vistaMisReclamaciones } from '../cliente/reclamaciones';
import { vistaUnirse } from '../cliente/unirse';
import { vistaLogin } from '../auth/login';
import { vistaRegistro } from '../auth/registro';
import { vista403 } from '../components/paginas';
import { vistaCartel } from '../gestor/cartel';
import { vistaDetalleReclamacion, vistaReclamacionesGestor } from '../gestor/devoluciones';
import { vistaEntidadGestor } from '../gestor/entidad';
import { vistaEstadisticasGestor } from '../gestor/estadisticas';
import { vistaHallazgosGestor } from '../gestor/hallazgos';
import { vistaZonasGestor } from '../gestor/zonas';
import { vistaSuperAdminPanel } from '../superadmin/panel';
import { vistaEstadisticasSuperadmin } from '../superadmin/estadisticas';
import { vistaSupervision } from '../superadmin/supervision';
import { rutaInicio } from './router';
import type { Ruta } from './router';

export const rutas: Ruta[] = [
  { ruta: '/', redirigir: rutaInicio },
  { ruta: '/login', vista: vistaLogin, titulo: 'Iniciar sesión', soloInvitados: true },
  { ruta: '/registro', vista: vistaRegistro, titulo: 'Crear cuenta', soloInvitados: true },

  // CLIENTE
  { ruta: '/entidades', vista: vistaSelectorEntidad, titulo: 'Elige tu centro', roles: ['CLIENTE'] },
  { ruta: '/perdidas', vista: vistaMisPerdidas, titulo: 'Mis pérdidas', roles: ['CLIENTE'] },
  { ruta: '/perdidas/:id', vista: vistaDetallePerdida, titulo: 'Detalle de pérdida', roles: ['CLIENTE'] },
  { ruta: '/hallazgos', vista: vistaCatalogoHallazgos, titulo: 'Objetos encontrados', roles: ['CLIENTE'] },
  { ruta: '/reclamaciones', vista: vistaMisReclamaciones, titulo: 'Mis reclamaciones', roles: ['CLIENTE'] },
  { ruta: '/unirse/:codigo', vista: vistaUnirse, titulo: 'Unirse a un centro', roles: ['CLIENTE'] },

  // GESTOR
  { ruta: '/gestor/reclamaciones', vista: vistaReclamacionesGestor, titulo: 'Reclamaciones', roles: ['GESTOR'] },
  { ruta: '/gestor/reclamaciones/:id', vista: vistaDetalleReclamacion, titulo: 'Revisar reclamación', roles: ['GESTOR'] },
  { ruta: '/gestor/hallazgos', vista: vistaHallazgosGestor, titulo: 'Hallazgos', roles: ['GESTOR'] },
  { ruta: '/gestor/zonas', vista: vistaZonasGestor, titulo: 'Zonas', roles: ['GESTOR'] },
  { ruta: '/gestor/entidad', vista: vistaEntidadGestor, titulo: 'Mi entidad', roles: ['GESTOR'] },
  { ruta: '/gestor/cartel', vista: vistaCartel, titulo: 'Cartel con QR', roles: ['GESTOR'] },
  { ruta: '/gestor/estadisticas', vista: vistaEstadisticasGestor, titulo: 'Estadísticas', roles: ['GESTOR'] },

  // SUPERADMIN
  { ruta: '/admin', vista: vistaSuperAdminPanel, titulo: 'Administración', roles: ['SUPERADMIN'] },
  { ruta: '/admin/supervision', vista: vistaSupervision, titulo: 'Supervisión', roles: ['SUPERADMIN'] },
  { ruta: '/admin/estadisticas', vista: vistaEstadisticasSuperadmin, titulo: 'Estadísticas', roles: ['SUPERADMIN'] },

  { ruta: '/403', vista: vista403, titulo: 'Acceso denegado' },
];
