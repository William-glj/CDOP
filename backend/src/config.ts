import 'dotenv/config';

function leerEntero(nombre: string, porDefecto: number): number {
  const valor = process.env[nombre];
  if (valor === undefined) {
    return porDefecto;
  }
  const parseado = Number(valor);
  return Number.isFinite(parseado) ? parseado : porDefecto;
}

export const config = {
  port: leerEntero('PORT', 4000),
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgres://postgres:postgres@localhost:5432/conserjeria',
  jwtSecret: process.env.JWT_SECRET ?? 'cambiar-este-secreto',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  /**
   * Orígenes permitidos por CORS, separados por comas (p. ej. la URL de Vercel).
   * Si se deja vacío se acepta cualquiera: la API se autentica con tokens Bearer
   * y no con cookies, así que no hay riesgo de CSRF.
   */
  corsOrigins: (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origen) => origen.trim())
    .filter((origen) => origen.length > 0),
};
