// Botón "Continuar con Google" con Google Identity Services.
// Google devuelve un idToken (JWT) que se envía al backend (POST /api/auth/google),
// que lo verifica y emite el JWT propio de la aplicación.
import { h } from '../components/ui';

interface GoogleId {
  initialize(config: { client_id: string; callback: (respuesta: { credential: string }) => void }): void;
  renderButton(elemento: HTMLElement, opciones: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

const URL_SCRIPT = 'https://accounts.google.com/gsi/client';
let cargaScript: Promise<void> | null = null;

function cargarScript(): Promise<void> {
  cargaScript ??= new Promise<void>((resolver, rechazar) => {
    const script = h('script', { src: URL_SCRIPT, async: true, defer: true });
    script.addEventListener('load', () => resolver());
    script.addEventListener('error', () => {
      cargaScript = null;
      rechazar(new Error('No se pudo cargar Google'));
    });
    document.head.append(script);
  });
  return cargaScript;
}

export function googleDisponible(): boolean {
  return Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
}

export function montarBotonGoogle(contenedor: HTMLElement, alRecibirToken: (idToken: string) => void): void {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId) return;

  cargarScript()
    .then(() => {
      const googleId = window.google?.accounts.id;
      if (!googleId) throw new Error('Google no disponible');
      googleId.initialize({ client_id: clientId, callback: (r) => alRecibirToken(r.credential) });
      googleId.renderButton(contenedor, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        locale: 'es',
        width: 320,
      });
    })
    .catch(() => {
      contenedor.replaceChildren(
        h('p', { class: 'text-center text-xs text-slate-500' }, 'El acceso con Google no está disponible ahora mismo.'),
      );
    });
}
