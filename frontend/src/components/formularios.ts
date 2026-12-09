// Formularios compartidos entre varias vistas (pérdidas y reclamaciones).
import type { Perdida, PerdidaInput } from '../types/entities';
import { CATEGORIAS, ZONAS } from '../utils/catalogos';
import { aFechaInput, fechaHoy, resumir } from '../utils/formato';
import { hayErrores, parsearZonas, validarPerdida, validarReclamacion } from '../utils/validacion';
import { selectorImagen } from './foto';
import { icono } from './iconos';
import {
  alerta,
  boton,
  campo,
  CLASE_CONTROL,
  conCarga,
  erroresDeApi,
  h,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  valorCampo,
} from './ui';

export function formularioPerdida(opciones: {
  inicial?: Perdida;
  textoBoton: string;
  alEnviar: (datos: PerdidaInput) => Promise<void>;
  alCancelar?: () => void;
}): HTMLFormElement {
  const { inicial } = opciones;
  const zonasIniciales = new Set(inicial?.zonas_posibles ?? []);
  const otrasZonas = (inicial?.zonas_posibles ?? []).filter((z) => !(ZONAS as readonly string[]).includes(z));

  const zonaError = h('div');
  const enviar = boton(opciones.textoBoton, { tipo: 'submit', testid: 'guardar-perdida', icono: 'check' });
  const foto = selectorImagen({
    etiqueta: 'Foto (opcional)',
    ayuda: 'Una foto del objeto, o de uno parecido, ayuda a reconocerlo.',
    inicial: inicial?.imagen,
  });

  const casillas = h(
    'div',
    { class: 'mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4' },
    ZONAS.map((zona) =>
      h(
        'label',
        {
          class:
            'flex min-h-11 cursor-pointer items-center gap-2 rounded-[14px] bg-white/75 px-4 py-2 text-sm font-semibold text-tinta ring-1 ring-inset ring-tinta/10 transition ' +
            'hover:ring-marca-300 has-checked:bg-marca-600 has-checked:text-white has-checked:ring-marca-600'
        },
        h('input', {
          type: 'checkbox',
          name: 'zonas',
          value: zona,
          checked: zonasIniciales.has(zona),
          class: 'h-4 w-4 rounded accent-white',
        }),
        zona,
      ),
    ),
  );

  const form = h(
    'form',
    { class: 'space-y-5', novalidate: true, 'data-testid': 'form-perdida' },
    h(
      'div',
      { class: 'grid gap-4 sm:grid-cols-2' },
      campo({ etiqueta: 'Categoría', nombre: 'categoria', tipo: 'select', opciones: CATEGORIAS, valor: inicial?.categoria }),
      campo({
        etiqueta: '¿Cuándo lo perdiste? (aprox.)',
        nombre: 'fecha_estimada',
        tipo: 'date',
        max: fechaHoy(),
        valor: aFechaInput(inicial?.fecha_estimada),
      }),
    ),
    campo({
      etiqueta: 'Descripción',
      nombre: 'descripcion',
      tipo: 'textarea',
      placeholder: 'Ej.: Sudadera azul marino con capucha, talla M',
      valor: inicial?.descripcion,
    }),
    foto.elemento,
    h(
      'fieldset',
      {},
      h('legend', { class: 'block text-sm font-semibold text-tinta' }, '¿Dónde pudo ser?'),
      casillas,
      h(
        'div',
        { class: 'mt-3' },
        campo({
          etiqueta: 'Otras zonas (separadas por comas)',
          nombre: 'otras_zonas',
          valor: otrasZonas.join(', '),
          placeholder: 'Ej.: Aula 2A, Vestuarios',
        }),
      ),
      h('p', { class: 'mt-1 hidden text-sm text-rose-600', 'data-error-de': 'zonas_posibles' }),
    ),
    zonaError,
    h(
      'div',
      { class: 'flex justify-end gap-2 border-t border-tinta/10 pt-5' },
      opciones.alCancelar ? boton('Cancelar', { variante: 'fantasma', alPulsar: opciones.alCancelar }) : null,
      enviar,
    ),
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();

    const marcadas = new FormData(form).getAll('zonas').map(String);
    const zonas = parsearZonas([...marcadas, valorCampo(form, 'otras_zonas')].join(','));
    const fecha = valorCampo(form, 'fecha_estimada');
    const borrador = {
      categoria: valorCampo(form, 'categoria'),
      descripcion: valorCampo(form, 'descripcion'),
      fecha_estimada: fecha,
      zonas_posibles: zonas,
    };

    const errores = validarPerdida(borrador);
    if (hayErrores(errores)) {
      mostrarErrores(form, errores);
      return;
    }

    const datos: PerdidaInput = {
      categoria: borrador.categoria,
      descripcion: borrador.descripcion,
      zonas_posibles: borrador.zonas_posibles,
      ...(fecha ? { fecha_estimada: fecha } : {}),
      imagen: foto.valor(),
    };
    if (foto.procesando()) {
      zonaError.replaceChildren(alerta('aviso', 'Espera a que termine de cargarse la foto.'));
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

/**
 * Formulario para reclamar un hallazgo. Si se pasan varias pérdidas abiertas,
 * el alumno elige a cuál corresponde; si solo hay una, va fija.
 */
export function formularioReclamacion(opciones: {
  perdidas: Perdida[];
  alEnviar: (datos: { perdida_id: string; respuesta_verificacion: string }) => Promise<void>;
  alCancelar: () => void;
}): HTMLFormElement {
  const zonaError = h('div');
  const enviar = boton('Enviar reclamación', { tipo: 'submit', variante: 'primario', testid: 'enviar-reclamacion', icono: 'mano' });
  const unica = opciones.perdidas.length === 1 ? opciones.perdidas[0] : null;

  const selector = unica
    ? h('input', { type: 'hidden', name: 'perdida_id', value: unica.id })
    : h(
        'div',
        {},
        h('label', { for: 'campo-perdida_id', class: 'block text-sm font-semibold text-tinta' }, '¿Cuál de tus pérdidas es?'),
        h(
          'select',
          {
            id: 'campo-perdida_id',
            name: 'perdida_id',
            class: CLASE_CONTROL,
          },
          h('option', { value: '' }, 'Selecciona…'),
          opciones.perdidas.map((p) => h('option', { value: p.id }, `${p.categoria} — ${resumir(p.descripcion, 50)}`)),
        ),
        h('p', { class: 'mt-1.5 hidden text-sm font-medium text-rose-600', 'data-error-de': 'perdida_id' }),
      );

  const form = h(
    'form',
    { class: 'w-full animate-entrar space-y-4 rounded-2xl bg-white/70 p-4 ring-1 ring-inset ring-white sm:p-5', novalidate: true, 'data-testid': 'form-reclamacion' },
    h(
      'div',
      { class: 'flex items-start gap-2.5 text-sm text-marca-900' },
      icono('candado', 'mt-0.5 h-4 w-4 text-marca-600'),
      h('p', {}, 'Conserjería comparará tu respuesta con una nota privada que solo ellos conocen.'),
    ),
    selector,
    campo({
      etiqueta: 'Prueba de propiedad',
      nombre: 'respuesta_verificacion',
      tipo: 'textarea',
      placeholder: 'Ej.: Tiene una pegatina roja en la tapa y mis iniciales por dentro',
      ayuda: 'Un detalle que no aparezca en la descripción pública: marcas, pegatinas, contenido…',
    }),
    zonaError,
    h('div', { class: 'flex justify-end gap-2' }, boton('Cancelar', { variante: 'fantasma', alPulsar: opciones.alCancelar }), enviar),
  );

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    limpiarErrores(form);
    zonaError.replaceChildren();

    const datos = {
      perdida_id: valorCampo(form, 'perdida_id'),
      respuesta_verificacion: valorCampo(form, 'respuesta_verificacion'),
    };
    const errores = validarReclamacion(datos);
    if (hayErrores(errores)) {
      mostrarErrores(form, errores);
      return;
    }

    void conCarga(enviar, async () => {
      try {
        await opciones.alEnviar(datos);
      } catch (error) {
        zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
      }
    });
  });

  return form;
}
