import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const disableLocalSeed = process.env.VITE_DISABLE_LOCAL_SEED === 'true';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      ...(disableLocalSeed
        ? { '@/data/memberRosterSeed': path.resolve(__dirname, 'src/data/memberRosterSeed.empty.ts') }
        : {}),
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('react-dom') || id.includes('react-router') || /[/\\]node_modules[/\\]react[/\\]/.test(id)) {
            return 'react-vendor';
          }
          if (id.includes('gsap') || id.includes('lenis')) {
            return 'gsap-vendor';
          }
          if (id.includes('motion') || id.includes('framer-motion')) {
            return 'motion-vendor';
          }
          if (id.includes('radix-ui') || id.includes('@radix-ui') || id.includes('cmdk') || id.includes('vaul')) {
            return 'ui-vendor';
          }
          if (id.includes('three')) {
            return 'three-vendor';
          }
          if (id.includes('@supabase')) {
            return 'supabase-vendor';
          }
          if (id.includes('zod')) {
            return 'zod-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
