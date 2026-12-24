import { defineConfig } from 'vite';

export default defineConfig({
  base: '/enter-gungeon-wiki/',
  server: {
    watch: {
      ignored: ['**/.vs/**', '**/.git/**'],
    },
  },
});