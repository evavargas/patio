import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// Reemplaza API_ORIGIN en dist/_headers por el origen de VITE_API_URL. En Cloudflare Pages (CF_PAGES=1) sin
// VITE_API_URL valido la compilacion falla: una CSP sin el origen de la API dejaria el panel roto.
function cspApiOrigin(apiUrl: string | undefined): Plugin {
  let outDir = '';
  return {
    name: 'patio-csp-api-origin',
    apply: 'build',
    configResolved: (config) => {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      let origin = '';
      try {
        origin = new URL(apiUrl ?? '').origin;
      } catch {
        if (process.env['CF_PAGES'] === '1') throw new Error('VITE_API_URL falta o no es una URL valida: la CSP del panel no puede armarse.');
        this.warn('VITE_API_URL no definida: dist/_headers conserva API_ORIGIN (valido solo para compilar localmente).');
        return;
      }
      const file = resolve(outDir, '_headers');
      writeFileSync(file, readFileSync(file, 'utf8').replaceAll('API_ORIGIN', origin));
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), cspApiOrigin(loadEnv(mode, process.cwd(), 'VITE_')['VITE_API_URL'] ?? process.env['VITE_API_URL'])],
  // El proxy evita CORS en desarrollo. En produccion el panel usa VITE_API_URL.
  server: { proxy: { '/v1': 'http://127.0.0.1:8080' } },
}));
