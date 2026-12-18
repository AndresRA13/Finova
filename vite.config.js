import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function walkFiles(dir, baseDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(walkFiles(full, baseDir));
    } else {
      const rel = `/${path.relative(baseDir, full).replace(/\\/g, '/')}`;
      files.push(rel);
    }
  }
  return files;
}

function finovaPwaPrecachePlugin() {
  let outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), 'dist');
  return {
    name: 'finova-pwa-precache',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'service-worker.js');
      if (!fs.existsSync(swPath)) return;

      const excluded = new Set(['/service-worker.js', '/404.html', '/robots.txt']);
      const allAssets = walkFiles(outDir).filter(
        (asset) => !excluded.has(asset) && !asset.endsWith('.map')
      );
      const precacheList = Array.from(new Set(['/', ...allAssets])).sort();
      const cacheName = `finova-pwa-${Date.now().toString(36)}`;

      let swCode = fs.readFileSync(swPath, 'utf8');
      swCode = swCode.replace(/__FINOVA_CACHE_NAME__/g, cacheName);
      swCode = swCode.replace(
        /\/\*__FINOVA_PRECACHE_START__\*\/[\s\S]*?\/\*__FINOVA_PRECACHE_END__\*\//,
        JSON.stringify(precacheList, null, 2)
      );
      fs.writeFileSync(swPath, swCode, 'utf8');
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), finovaPwaPrecachePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) {
            return 'vendor';
          }
          if (/node_modules[\\/]@?firebase[\\/]/.test(id)) {
            return 'firebase';
          }
          if (/node_modules[\\/]chart\.js[\\/]/.test(id)) {
            return 'chart';
          }
        },
      },
    },
  },
  base: '/',
});
