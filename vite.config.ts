import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

function getMediaPipeVersion(): string {
  try {
    const pkgPath = path.resolve(
      process.cwd(),
      'node_modules/@mediapipe/tasks-vision/package.json',
    );
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as { version?: string };
      if (pkg.version) return pkg.version;
    }
  } catch {
    // Fall back to unpinned latest only if package.json cannot be read.
  }
  return 'latest';
}

export default defineConfig(() => {
  const enableHttps = process.env.VITE_HTTPS === '1';
  const mpVersion = getMediaPipeVersion();

  return {
    base: './',
    plugins: [react(), ...(enableHttps ? [basicSsl()] : [])],
    define: {
      __MEDIAPIPE_WASM_URL__: JSON.stringify(
        `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${mpVersion}/wasm`,
      ),
    },
    server: {
      port: 5173,
    },
  };
});
