// Configuración de entorno para TODA la suite de tests.
// Se ejecuta antes de que se carguen los módulos de la aplicación, de modo que
// `src/config.ts` lea estos valores (apuntando a la base de datos de test).
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://postgres:postgres@localhost:5432/conserjeria_test';
process.env.JWT_SECRET = 'test-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.GOOGLE_CLIENT_ID = '';
