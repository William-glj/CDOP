// SUPERADMIN: panel global para crear/gestionar entidades y asignar gestores.
import {
  alerta,
  boton,
  botonConfirmable,
  campo,
  conCarga,
  h,
  limpiarErrores,
  mensajeDeError,
  mostrarErrores,
  pagina,
  tarjeta,
  toast,
  vacio,
  valorCampo,
} from '../components/ui';
import type { ContextoRuta } from '../core/router';
import { entidadesService } from '../services/entidades.service';
import { usuariosService } from '../services/usuarios.service';
import type { Entidad, EntidadInput, Usuario } from '../types/entities';

function generarSlug(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function insigniaActiva(activa: boolean): HTMLElement {
  return activa
    ? h('span', { class: 'inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800' }, 'Activa')
    : h('span', { class: 'inline-flex rounded-full bg-slate-200/70 px-2.5 py-1 text-xs font-bold text-suave' }, 'Suspendida');
}

export async function vistaSuperAdminPanel(_ctx: ContextoRuta): Promise<HTMLElement> {
  let entidades = await entidadesService.listar();
  const usuarios = await usuariosService.listar();
  const candidatos = usuarios.filter((u) => u.rol === 'CLIENTE');

  const lista = h('div', { class: 'grid gap-4', 'data-testid': 'lista-entidades-admin' });
  const zonaFormulario = h('div');

  const pintar = (): void => {
    lista.replaceChildren(
      ...(entidades.length > 0
        ? entidades.map((entidad) => tarjetaEntidad(entidad))
        : [vacio('Aún no hay entidades. Crea la primera para empezar.')]),
    );
  };

  const recargar = async (): Promise<void> => {
    entidades = await entidadesService.listar();
    pintar();
  };

  function seccionGestores(entidad: Entidad): HTMLElement {
    const zona = h('div', { class: 'mt-4' });
    const botonGestionar = boton('Gestionar gestores', { variante: 'secundario', pequeno: true, testid: `gestores-${entidad.id}` });

    botonGestionar.addEventListener('click', () => {
      if (zona.childElementCount > 0) {
        zona.replaceChildren();
        return;
      }
      void conCarga(botonGestionar, async () => {
        try {
          const gestores = await entidadesService.gestores(entidad.id);
          const selector = h(
            'select',
            { 'aria-label': 'Asignar gestor', class: 'rounded-xl border-0 bg-white/80 px-3 py-2 text-sm text-tinta ring-1 ring-inset ring-tinta/10 focus:outline-none focus:ring-2 focus:ring-marca-500' },
            h('option', { value: '' }, 'Elegir cliente…'),
            candidatos.map((u) => h('option', { value: u.id }, `${u.nombre} (${u.email})`)),
          );
          const asignar = boton('Asignar', { pequeno: true, alPulsar: () => {
            const usuarioId = selector.value;
            if (!usuarioId) {
              toast('Elige un cliente', 'aviso');
              return;
            }
            void conCarga(asignar, async () => {
              try {
                await entidadesService.asignarGestor(entidad.id, usuarioId);
                toast('Gestor asignado');
                await recargar();
                zona.replaceChildren();
              } catch (error) {
                toast(mensajeDeError(error), 'error');
              }
            });
          } });

          zona.replaceChildren(
            h('p', { class: 'text-xs font-bold text-marca-600' }, 'Gestores actuales'),
            gestores.length === 0
              ? h('p', { class: 'text-sm text-suave' }, 'Ningún gestor asignado.')
              : h(
                  'ul',
                  { class: 'divide-y divide-slate-100' },
                  gestores.map((g: Usuario) =>
                    h(
                      'li',
                      { class: 'flex items-center justify-between py-2' },
                      h('span', { class: 'text-sm text-suave' }, `${g.nombre} · ${g.email}`),
                      botonConfirmable('Revocar', '¿Revocar?', 'peligro', async () => {
                        await entidadesService.revocarGestor(entidad.id, g.id);
                        toast('Gestor revocado');
                        await recargar();
                        zona.replaceChildren();
                      }),
                    ),
                  ),
                ),
            h('div', { class: 'mt-3 flex items-end gap-2' }, selector, asignar),
          );
        } catch (error) {
          zona.replaceChildren(alerta('error', mensajeDeError(error)));
        }
      });
    });

    return h('div', { class: 'mt-2' }, botonGestionar, zona);
  }

  function seccionClientes(entidad: Entidad): HTMLElement {
    const zona = h('div', { class: 'mt-4' });
    const botonGestionar = boton('Gestionar clientes', { variante: 'secundario', pequeno: true, testid: `clientes-${entidad.id}` });

    botonGestionar.addEventListener('click', () => {
      if (zona.childElementCount > 0) {
        zona.replaceChildren();
        return;
      }
      void conCarga(botonGestionar, async () => {
        try {
          const clientes = await entidadesService.clientes(entidad.id);
          const vinculados = new Set(clientes.map((c) => c.id));
          const disponibles = candidatos.filter((u) => !vinculados.has(u.id));

          const selector = h(
            'select',
            { 'aria-label': 'Asignar cliente', class: 'rounded-xl border-0 bg-white/80 px-3 py-2 text-sm text-tinta ring-1 ring-inset ring-tinta/10 focus:outline-none focus:ring-2 focus:ring-marca-500' },
            h('option', { value: '' }, 'Elegir cliente…'),
            disponibles.map((u) => h('option', { value: u.id }, `${u.nombre} (${u.email})`)),
          );
          const asignar = boton('Asignar', { pequeno: true, alPulsar: () => {
            const usuarioId = selector.value;
            if (!usuarioId) {
              toast('Elige un cliente', 'aviso');
              return;
            }
            void conCarga(asignar, async () => {
              try {
                await entidadesService.asignarCliente(entidad.id, usuarioId);
                toast('Cliente asignado');
                zona.replaceChildren();
                botonGestionar.click();
              } catch (error) {
                toast(mensajeDeError(error), 'error');
              }
            });
          } });

          zona.replaceChildren(
            h('p', { class: 'text-xs font-bold text-marca-600' }, 'Clientes con acceso'),
            clientes.length === 0
              ? h('p', { class: 'text-sm text-suave' }, 'Ningún cliente asignado.')
              : h(
                  'ul',
                  { class: 'divide-y divide-slate-100' },
                  clientes.map((c: Usuario) =>
                    h(
                      'li',
                      { class: 'flex items-center justify-between py-2' },
                      h('span', { class: 'text-sm text-suave' }, `${c.nombre} · ${c.email}`),
                      botonConfirmable('Quitar', '¿Quitar acceso?', 'peligro', async () => {
                        await entidadesService.revocarCliente(entidad.id, c.id);
                        toast('Cliente desvinculado');
                        zona.replaceChildren();
                        botonGestionar.click();
                      }),
                    ),
                  ),
                ),
            h('div', { class: 'mt-3 flex items-end gap-2' }, selector, asignar),
          );
        } catch (error) {
          zona.replaceChildren(alerta('error', mensajeDeError(error)));
        }
      });
    });

    return h('div', { class: 'mt-2' }, botonGestionar, zona);
  }

  function tarjetaEntidad(entidad: Entidad): HTMLElement {
    return tarjeta(
      [
        h(
          'div',
          { class: 'flex flex-wrap items-start justify-between gap-3' },
          h(
            'div',
            {},
            h('p', { class: 'text-xs font-bold text-marca-600' }, entidad.tipo),
            h('h2', { class: 'mt-0.5 text-lg font-extrabold tracking-tight' }, entidad.nombre),
            h('p', { class: 'mt-1 text-sm text-suave' }, entidad.slug),
          ),
          insigniaActiva(entidad.activa),
        ),
        h(
          'div',
          { class: 'mt-4 flex flex-wrap gap-2' },
          entidad.activa
            ? botonConfirmable('Suspender', '¿Suspender? Pulsa otra vez', 'peligro', async () => {
                await entidadesService.suspender(entidad.id);
                toast('Entidad suspendida');
                await recargar();
              }, `suspender-${entidad.id}`)
            : botonConfirmable('Reactivar', '¿Reactivar? Pulsa otra vez', 'exito', async () => {
                await entidadesService.reactivar(entidad.id);
                toast('Entidad reactivada');
                await recargar();
              }, `reactivar-${entidad.id}`),
        ),
        seccionGestores(entidad),
        seccionClientes(entidad),
      ],
      'flex flex-col transition-colors duration-200 hover:border-marca-300',
      { 'data-testid': 'tarjeta-entidad-admin', 'data-id': entidad.id },
    );
  }

  const mostrarFormulario = (): void => {
    const enviar = boton('Crear entidad', { tipo: 'submit', testid: 'guardar-entidad', icono: 'check' });
    const zonaError = h('div');
    const form = h(
      'form',
      { class: 'space-y-5', novalidate: true, 'data-testid': 'form-entidad' },
      h(
        'div',
        { class: 'grid gap-4 sm:grid-cols-2' },
        campo({ etiqueta: 'Nombre', nombre: 'nombre', placeholder: 'Ej.: Instituto Demo' }),
        campo({ etiqueta: 'Tipo', nombre: 'tipo', placeholder: 'Ej.: Instituto, Gimnasio, Empresa' }),
      ),
      campo({ etiqueta: 'Slug (opcional)', nombre: 'slug', placeholder: 'Se genera solo si lo dejas vacío' }),
      zonaError,
      h('div', { class: 'flex justify-end gap-2 border-t border-tinta/10 pt-5' }, boton('Cancelar', { variante: 'fantasma', alPulsar: () => zonaFormulario.replaceChildren() }), enviar),
    );

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      limpiarErrores(form);
      zonaError.replaceChildren();

      const nombre = valorCampo(form, 'nombre');
      const tipo = valorCampo(form, 'tipo');
      const slug = valorCampo(form, 'slug') || generarSlug(nombre);

      const errores: Record<string, string> = {};
      if (!nombre.trim()) errores.nombre = 'Indica un nombre';
      if (!tipo.trim()) errores.tipo = 'Indica un tipo';
      if (Object.keys(errores).length > 0) {
        mostrarErrores(form, errores);
        return;
      }

      const datos: EntidadInput = { nombre, tipo, slug };
      void conCarga(enviar, async () => {
        try {
          await entidadesService.crear(datos);
          toast('Entidad creada');
          zonaFormulario.replaceChildren();
          await recargar();
        } catch (error) {
          zonaError.replaceChildren(alerta('error', mensajeDeError(error)));
        }
      });
    });

    zonaFormulario.replaceChildren(tarjeta([h('h2', { class: 'mb-4 text-2xl font-extrabold tracking-tight text-tinta' }, 'Nueva entidad'), form], 'animate-entrar p-6 sm:p-8'));
  };

  pintar();

  return pagina(
    {
      antetitulo: 'Superadmin',
      titulo: 'Administración de entidades',
      subtitulo: 'Crea entidades, asígnales gestores y suspende o reactiva su acceso.',
      acciones: boton('Nueva entidad', { alPulsar: mostrarFormulario, testid: 'nueva-entidad', icono: 'mas', variante: 'acento' }),
    },
    zonaFormulario,
    lista,
  );
}
