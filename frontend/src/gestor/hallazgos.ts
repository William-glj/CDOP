// GESTOR: registrar objetos encontrados, listarlos (con nota privada) y ver posibles dueños.
import { selectorImagen } from '../components/foto';
import { icono } from '../components/iconos';
import { tarjetaObjeto } from '../components/objeto';
import {
  alerta,
  boton,
  campo,
  chip,
  conCarga,
  erroresDeApi,
  estadistica,
  h,
  limpiarErrores,
  mensajeDeError,
  metadato,
  mostrarErrores,
  pagina,
  pestanas,
  rejillaEstadisticas,
  tarjeta,
  tituloOculto,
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

function selectorZonas(zonas: Zona[]): HTMLElement {
  return h(
    'div',
    {},
    h('label', { for: 'campo-zona_id', class: 'block text-sm font-semibold text-tinta' }, 'Zona de encuentro'),
    h(
      'select',
      { id: 'campo-zona_id', name: 'zona_id', class: 'mt-1.5 block w-full rounded-xl border-0 bg-white/80 px-3.5 py-2.5 text-tinta ring-1 ring-inset ring-tinta/10 focus:outline-none focus:ring-2 focus:ring-marca-500 sm:text-sm' },
      h('option', { value: '' }, 'Selecciona…'),
      zonas.map((zona) => h('option', { value: zona.id }, zona.nombre)),
    ),
    h('p', { id: 'error-zona_id', class: 'mt-1.5 hidden text-sm font-medium text-rose-600', 'data-error-de': 'zona_id' }),
  );
}

export function formularioHallazgo(opciones: {
  zonas: Zona[];
  alEnviar: (datos: HallazgoInput) => Promise<void>;
  alCancelar: () => void;
}): HTMLFormElement {
  const zonaError = h('div');
  const enviar = boton('Registrar hallazgo', { tipo: 'submit', testid: 'guardar-hallazgo', icono: 'check' });
  const foto = selectorImagen({
    etiqueta: 'Foto del objeto (opcional)',
    ayuda: 'La verá el cliente: que no se lean nombres ni los detalles de la nota privada.',
  });

  const form = h(
    'form',
    { class: 'space-y-5', novalidate: true, 'data-testid': 'form-hallazgo' },
    h(
      'div',
      { class: 'grid gap-4 sm:grid-cols-3' },
      campo({ etiqueta: 'Categoría', nombre: 'categoria', tipo: 'select', opciones: CATEGORIAS }),
      selectorZonas(opciones.zonas),
      campo({ etiqueta: 'Fecha', nombre: 'fecha_encuentro', tipo: 'date', valor: fechaHoy(), max: fechaHoy() }),
    ),
    h(
      'div',
      { class: 'grid gap-4 lg:grid-cols-2' },
      campo({
        etiqueta: 'Descripción pública',
        nombre: 'descripcion_publica',
        tipo: 'textarea',
        placeholder: 'Lo que verá el cliente. Ej.: Mochila negra de deporte',
        ayuda: 'No incluyas detalles que permitan a cualquiera "demostrar" que es suyo.',
      }),
      h(
        'div',
        { class: 'rounded-2xl bg-orange-50/90 p-4 ring-1 ring-orange-200' },
        h(
          'p',
          { class: 'mb-2 inline-flex items-center gap-1.5 rounded-full bg-linear-135 from-[#ffb86b] to-[#ff7eb3] px-2.5 py-0.5 text-xs font-bold text-white' },
          icono('candado', 'h-3.5 w-3.5'),
          'Solo el gestor',
        ),
        campo({
          etiqueta: 'Nota privada de verificación',
          nombre: 'nota_privada',
          tipo: 'textarea',
          placeholder: 'Ej.: Llavero de Totoro en la cremallera, libro de Física dentro',
          ayuda: 'Sirve para comprobar que quien reclama es el dueño real.',
        }),
      ),
    ),
    foto.elemento,
    zonaError,
    h(
      'div',
      { class: 'flex justify-end gap-2 border-t border-tinta/10 pt-5' },
      boton('Cancelar', { variante: 'fantasma', alPulsar: opciones.alCancelar }),
      enviar,
    ),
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
      imagen: foto.valor(),
    };
    if (foto.procesando()) {
      zonaError.replaceChildren(alerta('aviso', 'Espera a que termine de cargarse la foto.'));
      return;
    }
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
      ? h('p', { class: 'text-sm text-suave' }, 'Ninguna pérdida abierta se parece a este objeto.')
      : h(
          'ul',
          { class: 'space-y-2', 'data-testid': 'posibles-duenos' },
          coincidencias.map(({ perdida, puntuacion, usuarioNombre }) =>
            h(
              'li',
              { class: 'rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-inset ring-white' },
              h(
                'div',
                { class: 'flex items-start justify-between gap-3' },
                h('span', { class: 'text-sm font-medium text-tinta' }, perdida.descripcion),
                h(
                  'span',
                  { class: 'shrink-0 rounded-full bg-linear-135 from-marca-500 to-[#b46cff] px-2.5 py-0.5 text-xs font-bold text-white' },
                  pluralizar(puntuacion, 'punto', 'puntos'),
                ),
              ),
              h(
                'p',
                { class: 'mt-1 flex items-center gap-1.5 text-xs font-semibold text-marca-700', 'data-testid': 'nombre-dueno' },
                icono('usuario', 'h-3.5 w-3.5 text-marca-500'),
                usuarioNombre,
              ),
              h(
                'div',
                { class: 'mt-2 flex flex-wrap gap-1' },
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
  const zonaDuenos = h('div', { class: 'w-full empty:hidden' });
  const zonaEncuentro = hallazgo.zona_id ? (nombreZona.get(hallazgo.zona_id) ?? 'Zona') : 'Zona';

  const botonDuenos = boton('Ver posibles dueños', { variante: 'secundario', pequeno: true, icono: 'usuario', testid: 'ver-duenos' });
  botonDuenos.addEventListener('click', () => {
    if (zonaDuenos.childElementCount > 0) {
      zonaDuenos.replaceChildren();
      botonDuenos.lastChild!.textContent = 'Ver posibles dueños';
      return;
    }
    void conCarga(botonDuenos, async () => {
      try {
        await cargarPosiblesDuenos(hallazgo, zonaDuenos, nombreZona);
      } catch (error) {
        zonaDuenos.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    }).then(() => {
      botonDuenos.lastChild!.textContent = 'Ocultar posibles dueños';
    });
  });

  return tarjetaObjeto({
    categoria: hallazgo.categoria,
    titulo: hallazgo.descripcion_publica,
    estado: hallazgo.estado,
    imagen: hallazgo.imagen,
    metadatos: [metadato('ubicacion', zonaEncuentro), metadato('calendario', formatearFecha(hallazgo.fecha_encuentro))],
    cuerpo: [
      h(
        'div',
        { class: 'mt-4 flex items-start gap-2.5 rounded-2xl bg-orange-50/90 px-4 py-3 text-sm font-medium text-orange-950 ring-1 ring-orange-200', 'data-testid': 'nota-privada' },
        icono('candado', 'mt-0.5 h-4 w-4 text-orange-500'),
        h('span', {}, h('span', { class: 'font-semibold' }, 'Nota privada: '), hallazgo.nota_privada),
      ),
    ],
    pie: hallazgo.estado === 'EN_CUSTODIA' ? [botonDuenos, zonaDuenos] : [metadato('info', 'Ya asignado a una reclamación.')],
    atributos: { 'data-testid': 'tarjeta-hallazgo-admin', 'data-id': hallazgo.id },
  });
}

type FiltroHallazgo = 'TODOS' | EstadoHallazgo;

export async function vistaHallazgosGestor(_ctx: ContextoRuta): Promise<HTMLElement> {
  const [hallazgos, zonas] = await Promise.all([api.hallazgos.listarAdmin(), zonasService.listar()]);
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  let filtro: FiltroHallazgo = 'EN_CUSTODIA';

  const lista = h('div', { class: 'aparecer grid gap-3 md:grid-cols-2 xl:grid-cols-3', 'data-testid': 'lista-hallazgos-admin' });
  const zonaResumen = h('div');
  const zonaPestanas = h('div');
  const zonaFormulario = h('div');

  const contar = (estado: FiltroHallazgo): number =>
    estado === 'TODOS' ? hallazgos.length : hallazgos.filter((x) => x.estado === estado).length;

  const pintar = (): void => {
    const visibles = filtro === 'TODOS' ? hallazgos : hallazgos.filter((x) => x.estado === filtro);
    zonaResumen.replaceChildren(
      rejillaEstadisticas(
        estadistica('caja', contar('EN_CUSTODIA'), 'En custodia', 'cielo'),
        estadistica('reloj', contar('RESERVADO'), 'Reservados, por recoger', 'ambar'),
        estadistica('checkCirculo', contar('ENTREGADO'), 'Devueltos a su dueño', 'marca'),
      ),
    );
    zonaPestanas.replaceChildren(
      pestanas<FiltroHallazgo>(
        [
          { valor: 'EN_CUSTODIA', texto: 'En custodia', cuenta: contar('EN_CUSTODIA') },
          { valor: 'RESERVADO', texto: 'Reservados', cuenta: contar('RESERVADO') },
          { valor: 'ENTREGADO', texto: 'Entregados', cuenta: contar('ENTREGADO') },
          { valor: 'TODOS', texto: 'Todos', cuenta: contar('TODOS') },
        ],
        filtro,
        (valor) => {
          filtro = valor;
          pintar();
        },
      ),
    );
    lista.replaceChildren(
      ...(visibles.length > 0
        ? visibles.map((h) => tarjetaHallazgoAdmin(h, nombreZona))
        : [h('div', { class: 'md:col-span-2 xl:col-span-3' }, vacio('No hay hallazgos en este estado.', undefined, 'caja'))]),
    );
  };

  const mostrarFormulario = (): void => {
    zonaFormulario.replaceChildren(
      tarjeta(
        [
          h('h2', { class: 'text-2xl font-extrabold tracking-tight text-tinta' }, 'Registrar objeto encontrado'),
          h('p', { class: 'mb-6 mt-1 text-sm text-suave' }, 'La descripción pública la verá el cliente; la nota privada, nunca.'),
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
              filtro = 'EN_CUSTODIA';
              pintar();
            },
          }),
        ],
        'animate-entrar p-6 sm:p-8',
      ),
    );
    zonaFormulario.querySelector('select')?.focus();
  };

  pintar();

  return pagina(
    {
      antetitulo: 'Gestor',
      titulo: 'Hallazgos',
      subtitulo: 'Objetos que tu entidad tiene o ha tenido en custodia.',
      acciones: boton('Registrar hallazgo', { alPulsar: mostrarFormulario, testid: 'nuevo-hallazgo', icono: 'mas', variante: 'acento' }),
      lateral: zonaResumen,
    },
    zonaFormulario,
    h('section', { class: 'space-y-4' }, tituloOculto('Objetos registrados'), zonaPestanas, lista),
  );
}
