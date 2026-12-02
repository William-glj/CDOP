import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Ejecuta los archivos de test de forma secuencial para evitar carreras
    // sobre la base de datos compartida de los tests de integración.
    fileParallelism: false,
    setupFiles: ['./tests/setup-env.ts'],
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
