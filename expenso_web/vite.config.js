import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
    plugins: [react()],
    server: { port: 3000 },
    build: {
        outDir: 'dist',
        chunkSizeWarningLimit: 1000,
        rollupOptions: {
            output: {
                manualChunks: {
                    'react-vendor': ['react', 'react-dom', 'react-router-dom'],
                    'query-vendor': ['@tanstack/react-query'],
                    'charts-vendor': ['recharts'],
                    'form-vendor': ['react-hook-form', '@hookform/resolvers', 'zod'],
                    'icons-vendor': ['lucide-react'],
                },
            },
        },
    },
});
