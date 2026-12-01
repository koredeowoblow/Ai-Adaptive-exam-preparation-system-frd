import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    TanStackRouterVite(),
    react(),
    ...(process.env.ANALYZE === 'true'
      ? [
          visualizer({
            filename: 'dist/stats.json',
            template: 'raw-data',
            gzipSize: true,
            brotliSize: true,
          }),
        ]
      : []),
  ],
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    include: ['react-is', 'recharts'],
  },
  build: {
    rollupOptions: {
      onwarn(warning, defaultHandler) {
        // Suppress benign @__PURE__ invalid annotation comments from zod v4 in node_modules
        if (
          warning.code === 'INVALID_ANNOTATION' &&
          (warning.message?.includes('node_modules/zod') ||
            (warning as any).id?.includes('node_modules/zod') ||
            (warning as any).loc?.file?.includes('node_modules/zod'))
        ) {
          return;
        }
        if (warning.code === 'INVALID_ANNOTATION' && (warning as any).id?.includes('node_modules')) {
          return;
        }
        defaultHandler(warning);
      },
      output: {
        chunkFileNames: (chunkInfo) => {
          const facade = chunkInfo.facadeModuleId ? chunkInfo.facadeModuleId.replace(/\\/g, '/') : '';
          if (facade.includes('/src/routes/admin/')) {
            const file = facade.split('/src/routes/admin/')[1] || '';
            const clean = file
              .replace(/\.[jt]sx?$/, '')
              .replace(/\//g, '-')
              .replace(/^_/, '')
              .replace(/\$/g, '');
            return `assets/admin-${clean || chunkInfo.name}-[hash].js`;
          }
          if (facade.includes('/src/routes/exam/')) {
            const file = facade.split('/src/routes/exam/')[1] || '';
            const clean = file
              .replace(/\.[jt]sx?$/, '')
              .replace(/\//g, '-')
              .replace(/^_/, '')
              .replace(/\$/g, '');
            return `assets/exam-${clean || chunkInfo.name}-[hash].js`;
          }
          if (facade.includes('/src/routes/practice/')) {
            const file = facade.split('/src/routes/practice/')[1] || '';
            const clean = file
              .replace(/\.[jt]sx?$/, '')
              .replace(/\//g, '-')
              .replace(/^_/, '')
              .replace(/\$/g, '');
            return `assets/practice-${clean || chunkInfo.name}-[hash].js`;
          }
          return 'assets/[name]-[hash].js';
        },
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || '';
          if (/\.(woff2?|eot|ttf|otf)$/i.test(name)) {
            return 'assets/fonts/[name]-[hash][extname]';
          }
          if (/\.css$/i.test(name)) {
            return 'assets/css/[name]-[hash][extname]';
          }
          if (/\.(png|jpe?g|gif|svg|webp|ico)$/i.test(name)) {
            return 'assets/images/[name]-[hash][extname]';
          }
          return 'assets/[name]-[hash][extname]';
        },
        manualChunks(id) {
          if (id.includes('node_modules/katex/')) {
            return 'vendor-katex';
          }
          if (
            id.includes('node_modules/recharts/') ||
            id.includes('node_modules/d3-') ||
            id.includes('node_modules/victory-vendor/')
          ) {
            return 'vendor-charts';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-is/') ||
            id.includes('node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (
            id.includes('node_modules/@tanstack/') ||
            id.includes('node_modules/tiny-invariant/')
          ) {
            return 'vendor-tanstack';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'vendor-icons';
          }
          if (
            id.includes('node_modules/react-hook-form/') ||
            id.includes('node_modules/@hookform/') ||
            id.includes('node_modules/zod/')
          ) {
            return 'vendor-forms';
          }
          if (
            id.includes('node_modules/axios/') ||
            id.includes('node_modules/zustand/') ||
            id.includes('node_modules/sonner/')
          ) {
            return 'vendor-core';
          }
        },
      },
    },
    chunkSizeWarningLimit: 600,
  },
})
