import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

// Relative base + hash routing: the same build works on GitHub Pages (project or user site),
// on any sub-path, and in local preview without extra configuration.
export default defineConfig({
  base: './',
  plugins: [tailwindcss()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 4096,
  },
});
