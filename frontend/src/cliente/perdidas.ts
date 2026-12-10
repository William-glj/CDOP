// CLIENTE: listado de sus pérdidas, alta de nuevas y cierre.
import { formularioPerdida } from '../components/formularios';
import { icono } from '../components/iconos';
import { tarjetaObjeto } from '../components/objeto';
import {
  boton,
  botonConfirmable,
  enlaceBoton,
  estadistica,
  h,
  metadato,
  pagina,
  rejillaEstadisticas,
  seccion,
  tarjeta,
  toast,
  vacio,
} from '../components/ui';
import { api } from '../core/apiClient';
import type { ContextoRuta } from '../core/router';
import { obtenerEntidadActiva, obtenerSesion } from '../core/state';
import { zonasService } from '../services/zonas.service';
import type { Perdida, Reclamacion } from '../types/entities';
import { formatearFecha } from '../utils/formato';

export function tarjetaPerdida(
  perdida: Perdida,
  zonaNombre: (zonaId: string | null) => string | null,
  alCerrar: (p: Perdida) => Promise<void>,
): HTMLElement {
  const abierta = perdida.estado === 'ABIERTA';
  const zona = zonaNombre(perdida.zona_id);
  return tarjetaObjeto({
    categoria: perdida.categoria,
    titulo: perdida.descripcion,
    estado: perdida.estado,
    imagen: perdida.imagen,
    metadatos: [
      metadato('calendario', perdida.fecha_estimada ? formatearFecha(perdida.fecha_estimada) : 'Fecha desconocida'),
      zona ? metadato('ubicacion', zona) : null,
    ],
    pie: [
      enlaceBoton(abierta ? 'Ver coincidencias' : 'Ver detalle', `/perdidas/${perdida.id}`, {
        variante: abierta ? 'primario' : 'secundario',
        pequeno: true,
        iconoFinal: 'flecha',
        testid: 'ver-perdida',
      }),
      abierta
        ? botonConfirmable('Ya no lo busco', '¿Cerrar? Pulsa otra vez', 'fantasma', () => alCerrar(perdida), 'cerrar-perdida')
        : null,
    ],
    atributos: { 'data-testid': 'tarjeta-perdida', 'data-id': perdida.id },
  });
}

function reclamacionesEnCurso(reclamaciones: Reclamacion[]): number {
  return reclamaciones.filter((r) => r.estado === 'PENDIENTE' || (r.estado === 'APROBADA' && !r.fecha_entrega)).length;
}

export async function vistaMisPerdidas(ctx: ContextoRuta): Promise<HTMLElement> {
  if (!obtenerEntidadActiva()) {
    ctx.navegar('/entidades', { reemplazar: true });
    return h('div');
  }

  const zonas = await zonasService.listar();
  const nombreZona = new Map(zonas.map((z) => [z.id, z.nombre]));
  const zonaNombre = (zonaId: string | null): string | null => (zonaId ? (nombreZona.get(zonaId) ?? null) : null);

  const zonaResumen = h('div');
  const zonaListas = h('div', { class: 'space-y-10' });
  const zonaFormulario = h('div');

  const botonNueva = (): HTMLButtonElement =>
    boton('Reportar pérdida', { alPulsar: mostrarFormulario, testid: 'nueva-perdida', icono: 'mas', variante: 'acento' });

  // Baldosa final de la rejilla: atajo para reportar otra pérdida.
  const baldosaNueva = (): HTMLElement =>
    h(
      'button',
      {
        type: 'button',
        class:
          'flex min-h-48 flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-white bg-white/35 p-6 backdrop-blur ' +
          'text-marca-700 transition-colors hover:border-marca-500 hover:bg-white',
        onclick: mostrarFormulario,
      },
      h('span', { class: 'grid h-10 w-10 place-items-center rounded-full bg-marca-600 text-white' }, icono('mas')),
      h('span', { class: 'text-base font-bold' }, 'Reportar otra pérdida'),
    );

  const rejilla = (perdidas: Perdida[], conAtajo = false): HTMLElement =>
    h(
      'div',
      { class: 'aparecer grid gap-3 md:grid-cols-2 xl:grid-cols-3', 'data-testid': 'lista-perdidas' },
      perdidas.map((p) => tarjetaPerdida(p, zonaNombre, cerrar)),
      conAtajo ? baldosaNueva() : null,
    );

  const recargar = async (): Promise<void> => {
    const [perdidas, reclamaciones] = await Promise.all([api.perdidas.listar(), api.reclamaciones.mias()]);
    const abiertas = perdidas.filter((p) => p.estado === 'ABIERTA');
    const historial = perdidas.filter((p) => p.estado !== 'ABIERTA');

    zonaResumen.replaceChildren(
      rejillaEstadisticas(
        estadistica('buscar', abiertas.length, 'Buscando ahora', 'ambar'),
        estadistica('portapapeles', reclamacionesEnCurso(reclamaciones), 'Reclamaciones en curso', 'cielo'),
        estadistica('checkCirculo', perdidas.filter((p) => p.estado === 'RESUELTA').length, 'Objetos recuperados', 'marca'),
      ),
    );

    if (perdidas.length === 0) {
      zonaListas.replaceChildren(
        vacio('Todavía no has reportado ninguna pérdida. Cuéntanos qué has perdido y te avisaremos si aparece.', botonNueva(), 'etiqueta'),
      );
      return;
    }

    const bloques: HTMLElement[] = [
      h(
        'div',
        { class: 'space-y-4' },
        seccion('Buscando ahora'),
        abiertas.length > 0 ? rejilla(abiertas, true) : vacio('No tienes ninguna pérdida abierta.', botonNueva(), 'checkCirculo'),
      ),
    ];
    if (historial.length > 0) bloques.push(h('div', { class: 'space-y-4' }, seccion('Historial'), rejilla(historial)));
    zonaListas.replaceChildren(...bloques);
  };

  const cerrar = async (perdida: Perdida): Promise<void> => {
    try {
      await api.perdidas.cerrar(perdida.id);
      toast('Pérdida cerrada');
      await recargar();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'No se pudo cerrar', 'error');
    }
  };

  function mostrarFormulario(): void {
    zonaFormulario.replaceChildren(
      tarjeta(
        [
          h('h2', { class: 'text-2xl font-extrabold tracking-tight text-tinta' }, 'Reportar una pérdida'),
          h('p', { class: 'mb-6 mt-1 text-sm text-suave' }, 'Cuantos más detalles, mejores coincidencias encontraremos.'),
          formularioPerdida({
            zonas,
            textoBoton: 'Guardar pérdida',
            alCancelar: () => zonaFormulario.replaceChildren(),
            alEnviar: async (datos) => {
              await api.perdidas.crear(datos);
              toast('Pérdida registrada. Te mostraremos los objetos que se parezcan.');
              zonaFormulario.replaceChildren();
              await recargar();
            },
          }),
        ],
        'animate-entrar p-6 sm:p-8',
      ),
    );
    zonaFormulario.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    zonaFormulario.querySelector('select')?.focus();
  }

  await recargar();
  const nombre = obtenerSesion()?.usuario.nombre.split(/\s+/)[0];

  return pagina(
    {
      antetitulo: nombre ? `Hola, ${nombre}` : 'Cliente',
      titulo: 'Mis pérdidas',
      subtitulo: 'Reporta lo que has perdido y revisa si hay algo parecido en tu centro.',
      acciones: botonNueva(),
      lateral: zonaResumen,
    },
    zonaFormulario,
    zonaListas,
  );
}
