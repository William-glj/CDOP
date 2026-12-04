// GESTOR: registrar objetos encontrados, listarlos (con nota privada) y ver posibles dueños.
import {
  alerta,
  boton,
  campo,
  chip,
  conCarga,
  erroresDeApi,
  h,
  insigniaEstado,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  pagina,
  pestanas,
  tarjeta,
  toast,
  vacio,
  valorCampo,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { zonasService } from '../services/zonas.service';
import type { EstadoHallazgo, HallazgoAdmin, HallazgoInput, Zona } from '../types/entities';
import { CATEGORIAS } from '../utils/catalogos';
import { fechaHoy, formatearFecha, pluralizar } from '../utils/formato';
import { hayErrores, validarHallazgo } from '../utils/validacion';

const CLASE_SELECT =
  'mt-1 block w-full rounded-lg border-0 bg-white px-3 py-2 text-slate-900 shadow-sm ' +
  'ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-indigo-600 sm:text-sm';

function selectorZonas(zonas: Zona[]): HTMLElement {
  return h(
    'div',
    {},
    h('label', { for: 'campo-zona_id', class: 'block text-sm font-medium text-slate-700' }, 'Zona de encuentro'),
    h(
      'select',
      { id: 'campo-zona_id', name: 'zona_id', class: CLASE_SELECT },
      h('option', { value: '' }, 'Selecciona…'),
      zonas.map((zona) => h('option', { value: zona.id }, zona.nombre)),
    ),
    h('p', { id: 'error-zona_id', class: 'mt-1 hidden text-sm text-rose-600', 'data-error-de': 'zona_id' }),
  );
}

export function formularioHallazgo(opciones: {
  zonas: Zona[];
  alEnviar: (datos: HallazgoInput) => Promise<void>;
  alCancelar: () => void;
}): HTMLFormElement {
  const zonaError = h('div');
  const enviar = boton('Registrar hallazgo', { tipo: 'submit', testid: 'guardar-hallazgo' });

  const form = h(
    'form',
    { class: 'space-y-4', novalidate: true, 'data-testid': 'form-hallazgo' },
    h(
      'div',
      { class: 'grid gap-4 sm:grid-cols-3' },
      campo({ etiqueta: 'Categoría', nombre: 'categoria', tipo: 'select', opciones: CATEGORIAS }),
      selectorZonas(opciones.zonas),
      campo({ etiqueta: 'Fecha', nombre: 'fecha_encuentro', tipo: 'date', valor: fechaHoy(), max: fechaHoy() }),
    ),
    campo({
      etiqueta: 'Descripción pública',
      nombre: 'descripcion_publica',
      tipo: 'textarea',
      placeholder: 'Lo que verá el cliente. Ej.: Mochila negra de deporte',
      ayuda: 'No incluyas detalles que permitan a cualquiera "demostrar" que es suyo.',
    }),
    h(
      'div',
      { class: 'rounded-lg bg-amber-50 p-4 ring-1 ring-amber-200' },
      campo({
        etiqueta: '🔒 Nota privada de verificación',
        nombre: 'nota_privada',
        tipo: 'textarea',
        placeholder: 'Ej.: Llavero de Totoro en la cremallera, libro de Física dentro',
        ayuda: 'Solo la ve el gestor. Sirve para comprobar que quien reclama es el dueño real.',
      }),
    ),
    zonaError,
    h('div', { class: 'flex justify-end gap-2' }, boton('Cancelar', { variante: 'secundario', alPulsar: opciones.alCancelar }), enviar),
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();

    const datos: HallazgoInput = {
      categoria: valorCampo(form, 'categoria'),
      zona_id: valorCampo(form, 'zona_id'),
      fecha_encuentro: valorCampo(form, 'fecha_encuentro'),
      descripcion_publica: valorCampo(form, 'descripcion_publica'),
      nota_privada: valorCampo(form, 'nota_privada'),
    };
    const errores = validarHallazgo(datos);
    if (hayErrores(errores)) {
      mostrarErrores(form, errores);
      return;
    }

    void conCarga(enviar, async () => {
      try {
        await opciones.alEnviar(datos);
      } catch (error) {
        mostrarErrores(form, erroresDeApi(error));
        zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    });
  });

  return form;
}

async function cargarPosiblesDuenos(
  hallazgo: HallazgoAdmin,
  destino: HTMLElement,
  nombreZona: Map<string, string>,
): Promise<void> {
  const coincidencias = await api.coincidencias.paraHallazgo(hallazgo.id);
  destino.replaceChildren(
    coincidencias.length === 0
      ? h('p', { class: 'text-sm text-slate-500' }, 'Ninguna pérdida abierta se parece a este objeto.')
      : h(
          'ul',
          { class: 'divide-y divide-slate-100', 'data-testid': 'posibles-duenos' },
          coincidencias.map(({ perdida, puntuacion }) =>
            h(
              'li',
              { class: 'py-2 text-sm' },
              h(
                'div',
                { class: 'flex justify-between gap-2' },
                h('span', { class: 'font-medium text-slate-800' }, perdida.descripcion),
                h('span', { class: 'shrink-0 text-xs text-indigo-600' }, pluralizar(puntuacion, 'punto', 'puntos')),
              ),
              h(
                'div',
                { class: 'mt-1 flex flex-wrap gap-1' },
                chip(perdida.categoria),
                perdida.zona_id ? chip(nombreZona.get(perdida.zona_id) ?? 'Zona') : null,
                perdida.fecha_estimada ? chip(formatearFecha(perdida.fecha_estimada)) : null,
              ),
            ),
          ),
        ),
  );
}

export function tarjetaHallazgoAdmin(
  hallazgo: HallazgoAdmin,
  nombreZona: Map<string, string>,
): HTMLElement {
  const zonaDuenos = h('div', { class: 'mt-3' });
  const zonaEncuentro = hallazgo.zona_id ? (nombreZona.get(hallazgo.zona_id) ?? 'Zona') : 'Zona';

  const botonDuenos = boton('Ver posibles dueños', { variante: 'secundario', pequeno: true, testid: 'ver-duenos' });
  botonDuenos.addEventListener('click', () => {
    if (zonaDuenos.childElementCount > 0) {
      zonaDuenos.replaceChildren();
      botonDuenos.textContent = 'Ver posibles dueños';
      return;
    }
    void conCarga(botonDuenos, async () => {
      try {
        await cargarPosiblesDuenos(hallazgo, zonaDuenos, nombreZona);
      } catch (error) {
        zonaDuenos.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    }).then(() => {
      botonDuenos.textContent = 'Ocultar posibles dueños';
    });
  });

  return tarjeta(
    [
      h(
        'div',
        { class: 'flex items-start justify-between gap-3' },
        h(
          'div',
          {},
          h('p', { class: 'text-xs font-medium uppercase tracking-wide text-indigo-600' }, hallazgo.categoria),
          h('h2', { class: 'mt-1 font-semibold text-slate-900' }, hallazgo.descripcion_publica),
        ),
        insigniaEstado(hallazgo.estado),
      ),
      h('p', { class: 'mt-2 text-sm text-slate-500' }, `${zonaEncuentro} · ${formatearFecha(hallazgo.fecha_encuentro)}`),
      h(
        'p',
        { class: 'mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900', 'data-testid': 'nota-privada' },
        h('span', { class: 'font-medium' }, '🔒 Nota privada: '),
        hallazgo.nota_privada,
      ),
      hallazgo.estado === 'EN_CUSTODIA' ? h('div', { class: 'mt-3' }, botonDuenos) : null,
      zonaDuenos,
    ],
    '',
    { 'data-testid': 'tarjeta-hallazgo-admin', 'data-id': hallazgo.id },
  );
}

type FiltroHallazgo = 'TODOS' | EstadoHallazgo;

export async function vistaHallazgosGestor(_ctx: ContextoRuta): Promise<HTMLElement> {
  const [hallazgos, zonas] = await Promise.all([api.hallazgos.listarAdmin(), zonasService.listar()]);
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  let filtro: FiltroHallazgo = 'EN_CUSTODIA';

  const lista = h('div', { class: 'grid gap-4 md:grid-cols-2', 'data-testid': 'lista-hallazgos-admin' });
  const zonaFormulario = h('div');

  const pintar = (): void => {
    const visibles = filtro === 'TODOS' ? hallazgos : hallazgos.filter((x) => x.estado === filtro);
    lista.replaceChildren(
      ...(visibles.length > 0
        ? visibles.map((h) => tarjetaHallazgoAdmin(h, nombreZona))
        : [vacio('No hay hallazgos en este estado.')]),
    );
  };

  const mostrarFormulario = (): void => {
    zonaFormulario.replaceChildren(
      tarjeta([
        h('h2', { class: 'mb-4 font-semibold text-slate-900' }, 'Registrar objeto encontrado'),
        formularioHallazgo({
          zonas,
          alCancelar: () => zonaFormulario.replaceChildren(),
          alEnviar: async (datos) => {
            await api.hallazgos.crear(datos);
            toast('Hallazgo registrado');
            zonaFormulario.replaceChildren();
            const actuales = await api.hallazgos.listarAdmin();
            hallazgos.length = 0;
            hallazgos.push(...actuales);
            pintar();
          },
        }),
      ]),
    );
    zonaFormulario.querySelector('select')?.focus();
  };

  pintar();

  return pagina(
    {
      titulo: 'Hallazgos',
      subtitulo: 'Objetos que tu entidad tiene o ha tenido en custodia.',
      acciones: boton('+ Registrar hallazgo', { alPulsar: mostrarFormulario, testid: 'nuevo-hallazgo' }),
    },
    zonaFormulario,
    pestanas<FiltroHallazgo>(
      [
        { valor: 'EN_CUSTODIA', texto: 'En custodia' },
        { valor: 'RESERVADO', texto: 'Reservados' },
        { valor: 'ENTREGADO', texto: 'Entregados' },
        { valor: 'TODOS', texto: 'Todos' },
      ],
      filtro,
      (valor) => {
        filtro = valor;
        pintar();
      },
    ),
    lista,
  );
}
