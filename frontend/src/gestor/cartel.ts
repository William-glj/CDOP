// GESTOR: cartel A4 para imprimir y colgar en la conserjería. Lleva el QR que
// abre /unirse/:codigo y el código escrito para quien no pueda escanearlo.
import { icono } from '../components/iconos';
import { codigoQr, enlaceUnirse } from '../components/qr';
import { boton, enlaceBoton, h } from '../components/ui';
import { entidadesService } from '../services/entidades.service';

const PASOS: Array<[string, string]> = [
  ['Escanea el QR', 'con la cámara del móvil'],
  ['Crea tu cuenta', 'o inicia sesión si ya tienes'],
  ['Busca o avisa', 'de lo que has perdido'],
];

export async function vistaCartel(): Promise<HTMLElement> {
  const [entidad, invitacion] = await Promise.all([entidadesService.miEntidad(), entidadesService.miInvitacion()]);
  const enlace = enlaceUnirse(invitacion.codigo);
  const dominio = window.location.host;

  const barra = h(
    'div',
    { class: 'mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden' },
    enlaceBoton('Volver', '/gestor/entidad', { variante: 'fantasma', icono: 'atras' }),
    h(
      'div',
      { class: 'flex items-center gap-3' },
      h('p', { class: 'hidden text-sm font-medium text-suave sm:block' }, 'Se imprime en A4 sin la navegación.'),
      boton('Imprimir', { icono: 'documento', testid: 'imprimir-cartel', alPulsar: () => window.print() }),
    ),
  );

  const cartel = h(
    'article',
    {
      class:
        'mx-auto flex aspect-[210/297] w-full max-w-[640px] flex-col rounded-[28px] bg-white px-10 py-10 text-center text-tinta ' +
        'shadow-elevada ring-1 ring-tinta/5 print:aspect-auto print:h-[277mm] print:max-w-none print:rounded-none print:shadow-none print:ring-0',
      'data-testid': 'cartel',
    },
    h(
      'header',
      { class: 'flex items-center justify-between gap-3 text-left' },
      h(
        'p',
        { class: 'flex items-center gap-2 text-sm font-extrabold' },
        h(
          'span',
          { class: 'grid h-8 w-8 place-items-center rounded-[10px] bg-linear-135 from-[#ff7eb3] to-marca-500 text-white print:bg-marca-600' },
          icono('etiqueta', 'h-4 w-4'),
        ),
        'Conserjería Digital',
      ),
      h('p', { class: 'text-right text-xs font-bold text-suave' }, entidad.tipo),
    ),
    h(
      'div',
      { class: 'flex flex-1 flex-col items-center justify-center' },
      h('p', { class: 'text-sm font-extrabold uppercase tracking-[0.2em] text-marca-600' }, entidad.nombre),
      h('h1', { class: 'mt-3 text-[44px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[56px]' }, '¿Has perdido algo?'),
      h(
        'p',
        { class: 'mx-auto mt-3 max-w-sm text-base font-medium leading-relaxed text-suave' },
        'Consulta lo que se ha encontrado aquí y avisa si echas algo en falta.',
      ),
      h(
        'div',
        { class: 'mt-7 rounded-[24px] p-[3px] bg-linear-135 from-[#ff7eb3] to-marca-500' },
        h('div', { class: 'rounded-[21px] bg-white p-3' }, codigoQr(enlace, `Código QR para unirse a ${entidad.nombre}`, 'h-52 w-52 sm:h-60 sm:w-60')),
      ),
      h('p', { class: 'mt-5 text-xs font-bold text-suave' }, `¿Sin cámara? Entra en ${dominio} y escribe el código`),
      h('p', { class: 'mt-1 font-mono text-[32px] font-extrabold tracking-[0.2em]', 'data-testid': 'cartel-codigo' }, invitacion.codigo),
    ),
    h(
      'ol',
      { class: 'mt-6 grid grid-cols-3 gap-3 text-left' },
      PASOS.map(([titulo, texto], i) =>
        h(
          'li',
          { class: 'rounded-2xl bg-marca-50 px-3 py-3' },
          h('span', { class: 'grid h-7 w-7 place-items-center rounded-full bg-marca-600 text-xs font-extrabold text-white' }, String(i + 1)),
          h('p', { class: 'mt-2 text-sm font-extrabold leading-tight' }, titulo),
          h('p', { class: 'mt-0.5 text-xs font-medium leading-snug text-suave' }, texto),
        ),
      ),
    ),
    h(
      'p',
      { class: 'mt-5 text-[11px] font-medium text-suave' },
      'Para devolverte un objeto comprobamos que es tuyo con un detalle que solo conoce su dueño.',
    ),
  );

  return h('section', { class: 'animate-entrar' }, barra, cartel);
}
