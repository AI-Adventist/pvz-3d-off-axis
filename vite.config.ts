import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [
    react()
  ],
  optimizeDeps: {
    exclude: [
      'lucide-react',
      '@mediapipe/face_mesh',
      '@mediapipe/camera_utils',
      '@mediapipe/drawing_utils',
      '@mediapipe/tasks-vision',
      'three'
    ]
  },
  build: {
    // Round 14: Use esbuild for faster minification
    minify: 'esbuild',
    // Round 14: Enable CSS code splitting
    cssCodeSplit: true,
    // Round 14: Target modern browsers for smaller output
    target: 'es2020',
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
          lucide: ['lucide-react'],
          // Round 12: Separate tasks-vision for Worker use
          mediapipe: ['@mediapipe/tasks-vision']
        },
        // Round 14: Compact chunk file names
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      },
      external: [
        '@mediapipe/face_mesh',
        '@mediapipe/camera_utils',
        '@mediapipe/drawing_utils'
      ]
    }
  },
  // Round 14: Enable modulePreload warnings suppression
  modulePreload: {
    warnPotentialMissingPreloads: false
  },
  // Round 12: Worker configuration
  worker: {
    format: 'es',
    plugins: () => [react()]
  },
  // LAN access: listen on all interfaces
  server: {
    host: '0.0.0.0',
    port: 5173
  }
});
