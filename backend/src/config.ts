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
};
