import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function pdfWorkerAsJsPlugin() {
  return {
    name: 'pdf-worker-as-js',
    generateBundle(_, bundle) {
      const renames = [];
      for (const [fileName, asset] of Object.entries(bundle)) {
        if (fileName.endsWith('.mjs') && fileName.includes('pdf.worker')) {
          const newName = fileName.replace(/\.mjs$/, '.js');
          renames.push([fileName, newName]);
          this.emitFile({
            type: 'asset',
            fileName: newName,
            source: asset.source,
          });
          delete bundle[fileName];
        }
      }
      if (renames.length > 0) {
        for (const item of Object.values(bundle)) {
          if (item.type === 'chunk' && typeof item.code === 'string') {
            for (const [oldName, newName] of renames) {
              item.code = item.code.split(oldName).join(newName);
            }
          }
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), pdfWorkerAsJsPlugin()],
  base: process.env.VITE_BASE_PATH || '/demo/',
  server: {
    strictPort: true,
    port: 5180,
  },
  build: {
    target: 'esnext',
  },
});
