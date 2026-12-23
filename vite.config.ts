import path from 'path';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';

// Keep the Python runtime out of the initial page load and serve it from this origin.
function pythonAssets(): Plugin {
  const assets: Record<string, string> = {
    'pyodide.mjs': 'text/javascript',
    'pyodide.asm.mjs': 'text/javascript',
    'pyodide.asm.wasm': 'application/wasm',
    'python_stdlib.zip': 'application/zip',
    'pyodide-lock.json': 'application/json',
  };
  const read = (file: string) => readFileSync(path.resolve(__dirname, 'node_modules/pyodide', file));
  return {
    name: 'python-assets',
    configureServer(server) {
      server.middlewares.use('/python-runtime', (req, res, next) => {
        const file = req.url?.split('?')[0].slice(1) ?? '';
        if (!Object.hasOwn(assets, file)) return next();
        res.setHeader('Content-Type', assets[file]);
        res.end(read(file));
      });
    },
    generateBundle() {
      for (const file of Object.keys(assets)) {
        this.emitFile({ type: 'asset', fileName: 'python-runtime/' + file, source: read(file) });
      }
    },
  };
}

import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), pythonAssets()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      worker: {
        format: 'es',
      },
      build: {
        rollupOptions: {
          input: {
            home: path.resolve(__dirname, 'index.html'),
            docs: path.resolve(__dirname, 'docs/index.html'),
            visualizer: path.resolve(__dirname, 'visualizer/index.html'),
            visualizerJavascript: path.resolve(__dirname, 'visualizer/javascript/index.html'),
            visualizerPython: path.resolve(__dirname, 'visualizer/python/index.html'),
            visualizerJava: path.resolve(__dirname, 'visualizer/java/index.html'),
            visualizerCpp: path.resolve(__dirname, 'visualizer/cpp/index.html'),
          },
          output: {
            manualChunks: {
              'vendor-react': ['react', 'react-dom'],
              'vendor-framer': ['framer-motion'],
              'vendor-monaco': ['@monaco-editor/react'],
              'vendor-icons': ['lucide-react'],
              'vendor-markdown': ['react-markdown', 'remark-gfm'],
              'vendor-acorn': ['acorn']
            }
          }
        },
      },
      optimizeDeps: {
        exclude: ['web-tree-sitter'],
      }
    };
});
