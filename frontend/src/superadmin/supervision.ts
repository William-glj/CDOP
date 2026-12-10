// SUPERADMIN: supervisión global (solo lectura) de pérdidas, hallazgos y
// reclamaciones, con opción de corregir el estado de un registro.
import { icono } from '../components/iconos';
import {
  boton,
  chip,
  h,
  insigniaEstado,
  pagina,
  pestanas,
  toast,
  vacio,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { entidadesService } from '../services/entidades.service';
import type {
  Estado,
  EstadoHallazgo,
  EstadoPerdida,
  EstadoReclamacion,
  HallazgoAdmin,
  Perdida,
  Reclamacion,
} from '../types/entities';
import { resumir } from '../utils/formato';

type Pestana = 'perdidas' | 'hallazgos' | 'reclamaciones';

const ESTADOS_PERDIDA: readonly EstadoPerdida[] = ['ABIERTA', 'RESUELTA', 'CERRADA'];
const ESTADOS_HALLAZGO: readonly EstadoHallazgo[] = ['EN_CUSTODIA', 'RESERVADO', 'ENTREGADO'];
const ESTADOS_RECLAMACION: readonly EstadoReclamacion[] = ['PENDIENTE', 'APROBADA', 'RECHAZADA'];

const CLASE_SELECT =
  'rounded-xl border-0 bg-white/80 px-2.5 py-1.5 text-sm text-tinta ring-1 ring-inset ring-tinta/10 focus:outline-none focus:ring-2 focus:ring-marca-500';

function selectorEstado(actual: Estado, opciones: readonly string[]): HTMLSelectElement {
  const sel = h('select', { class: CLASE_SELECT, 'aria-label': 'Corregir estado' });
  for (const opcion of opciones) {
    sel.append(h('option', { value: opcion }, opcion));
  }
  sel.value = actual;
  return sel;
}

/** Modal nativo de confirmación de borrado. Devuelve `true` si el usuario confirma. */
function confirmarEliminacion(mensaje: string): Promise<boolean> {
  return new Promise((resolver) => {
    let fondo: HTMLElement;
    const cerrar = (confirmado: boolean): void => {
      fondo.remove();
      document.removeEventListener('keydown', alEsc);
      resolver(confirmado);
    };
    const alEsc = (evento: KeyboardEvent): void => {
      if (evento.key === 'Escape') cerrar(false);
    };
    fondo = h(
      'div',
      {
        class: 'fixed inset-0 z-50 grid place-items-center bg-tinta/40 p-4 backdrop-blur-sm',
        role: 'dialog',
        'aria-modal': 'true',
        'data-testid': 'modal-confirmacion',
        onclick: (evento) => {
          if (evento.target === fondo) cerrar(false);
        },
      },
      h(
        'div',
        { class: 'cristal animate-entrar w-full max-w-sm rounded-[22px] p-6 shadow-elevada' },
        h('p', { class: 'inline-flex items-center gap-2 text-lg font-bold text-tinta' }, icono('papelera', 'h-5 w-5 text-rose-500'), '¿Eliminar este registro?'),
        h('p', { class: 'mt-2 text-sm text-suave' }, mensaje),
        h(
          'div',
          { class: 'mt-6 flex justify-end gap-2' },
          boton('Cancelar', { variante: 'secundario', pequeno: true, alPulsar: () => cerrar(false) }),
          boton('Eliminar', { variante: 'peligro', pequeno: true, icono: 'papelera', testid: 'confirmar-eliminar', alPulsar: () => cerrar(true) }),
        ),
      ),
    );
    document.addEventListener('keydown', alEsc);
    document.body.append(fondo);
    fondo.querySelector<HTMLButtonElement>('[data-testid="confirmar-eliminar"]')?.focus();
  });
}

function fila(
  clave: string,
  entidad: string,
  etiqueta: string,
  actual: Estado,
  opciones: readonly string[],
  alGuardar: (estado: Estado) => Promise<void>,
  alEliminar: () => Promise<void>,
): HTMLLIElement {
  const selector = selectorEstado(actual, opciones);
  const guardar = boton('Guardar', { pequeno: true, variante: 'secundario' });
  guardar.addEventListener('click', () => {
    void (async () => {
      try {
        await alGuardar(selector.value as Estado);
        toast('Estado actualizado');
      } catch (error) {
        toast(error instanceof Error ? error.message : 'No se pudo actualizar', 'error');
      }
    })();
  });

  const eliminar = boton('Eliminar', { pequeno: true, variante: 'peligro', icono: 'papelera', testid: 'eliminar-fila' });
  eliminar.addEventListener('click', () => {
    void (async () => {
      try {
        const confirmado = await confirmarEliminacion(
          '¿Estás seguro de que deseas eliminar este registro? Esta acción no se puede deshacer.',
        );
        if (!confirmado) return;
        await alEliminar();
        toast('Registro eliminado');
      } catch (error) {
        toast(error instanceof Error ? error.message : 'No se pudo eliminar', 'error');
      }
    })();
  });

  return h(
    'li',
    { class: 'flex flex-wrap items-center justify-between gap-3 px-5 py-3 transition hover:bg-white/50 sm:px-6', 'data-testid': 'fila-supervision', 'data-id': clave },
    h('div', { class: 'min-w-0' },
      h('div', { class: 'mb-1 flex flex-wrap items-center gap-1.5' }, chip(entidad), insigniaEstado(actual)),
      h('p', { class: 'font-bold text-tinta' }, resumir(etiqueta, 70)),
    ),
    h('div', { class: 'flex items-center gap-2' }, selector, guardar, eliminar),
  );
}

export async function vistaSupervision(_ctx: ContextoRuta): Promise<HTMLElement> {
  const entidades = await entidadesService.listar();
  const nombrePorEntidad = new Map(entidades.map((e) => [e.id, e.nombre]));
  const nombreEntidad = (entidadId: string): string => nombrePorEntidad.get(entidadId) ?? 'Sin entidad';

  const lista = h('div', { 'data-testid': 'lista-supervision' });
  let pestana: Pestana = 'perdidas';
  let filtroEntidad = '';

  const filtro = h(
    'select',
    {
      'aria-label': 'Filtrar por entidad',
      class: 'min-h-11 rounded-xl border-0 bg-white/80 px-3 py-2 text-sm text-tinta ring-1 ring-inset ring-tinta/10 focus:outline-none focus:ring-2 focus:ring-marca-500',
    },
    h('option', { value: '' }, 'Todas las entidades'),
    entidades.map((e) => h('option', { value: e.id }, e.nombre)),
  );

  const pintarPerdidas = async (): Promise<void> => {
    const perdidas: Perdida[] = await api.perdidas.listarTodas();
    const visibles = filtroEntidad ? perdidas.filter((p) => p.entidad_id === filtroEntidad) : perdidas;
    lista.replaceChildren(
      visibles.length === 0
        ? vacio(filtroEntidad ? 'No hay pérdidas en esta entidad.' : 'No hay pérdidas.')
        : h('ul', { class: 'cristal divide-y divide-tinta/5 overflow-hidden rounded-[22px]' },
            visibles.map((p) =>
              fila(p.id, nombreEntidad(p.entidad_id), `${p.categoria} — ${p.descripcion}`, p.estado, ESTADOS_PERDIDA,
                (estado) => api.perdidas.corregirEstado(p.id, estado as EstadoPerdida).then(() => pintarPerdidas()),
                () => api.perdidas.eliminar(p.id).then(() => pintarPerdidas())),
            ),
          ),
    );
  };

  const pintarHallazgos = async (): Promise<void> => {
    const hallazgos: HallazgoAdmin[] = await api.hallazgos.listarAdmin();
    const visibles = filtroEntidad ? hallazgos.filter((x) => x.entidad_id === filtroEntidad) : hallazgos;
    lista.replaceChildren(
      visibles.length === 0
        ? vacio(filtroEntidad ? 'No hay hallazgos en esta entidad.' : 'No hay hallazgos.')
        : h('ul', { class: 'cristal divide-y divide-tinta/5 overflow-hidden rounded-[22px]' },
            visibles.map((x) =>
              fila(x.id, nombreEntidad(x.entidad_id), `${x.categoria} — ${x.descripcion_publica}`, x.estado, ESTADOS_HALLAZGO,
                (estado) => api.hallazgos.corregirEstado(x.id, estado as EstadoHallazgo).then(() => pintarHallazgos()),
                () => api.hallazgos.eliminar(x.id).then(() => pintarHallazgos())),
            ),
          ),
    );
  };

  const pintarReclamaciones = async (): Promise<void> => {
    const reclamaciones: Reclamacion[] = await api.reclamaciones.todas();
    const visibles = filtroEntidad ? reclamaciones.filter((r) => r.entidad_id === filtroEntidad) : reclamaciones;
    lista.replaceChildren(
      visibles.length === 0
        ? vacio(filtroEntidad ? 'No hay reclamaciones en esta entidad.' : 'No hay reclamaciones.')
        : h('ul', { class: 'cristal divide-y divide-tinta/5 overflow-hidden rounded-[22px]' },
            visibles.map((r) =>
              fila(r.id, nombreEntidad(r.entidad_id), `Reclamación: ${resumir(r.respuesta_verificacion, 70)}`, r.estado, ESTADOS_RECLAMACION,
                (estado) => api.reclamaciones.corregirEstado(r.id, estado as EstadoReclamacion).then(() => pintarReclamaciones()),
                () => api.reclamaciones.eliminar(r.id).then(() => pintarReclamaciones())),
            ),
          ),
    );
  };

  const pintar = async (): Promise<void> => {
    if (pestana === 'perdidas') await pintarPerdidas();
    else if (pestana === 'hallazgos') await pintarHallazgos();
    else await pintarReclamaciones();
  };

  filtro.addEventListener('change', () => {
    filtroEntidad = filtro.value;
    void pintar();
  });

  await pintar();

  return pagina(
    { antetitulo: 'Superadmin', titulo: 'Supervisión', subtitulo: 'Registros globales de todas las entidades. Corrige un estado si es necesario.' },
    h(
      'div',
      { class: 'space-y-4' },
      pestanas<Pestana>(
        [
          { valor: 'perdidas', texto: 'Pérdidas' },
          { valor: 'hallazgos', texto: 'Hallazgos' },
          { valor: 'reclamaciones', texto: 'Reclamaciones' },
        ],
        pestana,
        (valor) => {
          pestana = valor;
          void pintar();
        },
      ),
      h('div', { class: 'flex items-center gap-2' }, filtro),
    ),
    lista,
  );
}
