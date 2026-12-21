import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

// Relative base + hash routing: the same build works on GitHub Pages (project or user site),
// on any sub-path, and in local preview without extra configuration.
// Two entries: the admin demo at / and the customer storefront at /shop/.
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        shop: resolve(import.meta.dirname, 'shop/index.html'),
      },
    },
  },
});
