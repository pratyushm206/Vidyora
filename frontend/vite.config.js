import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    server: {
        // Pre-bundle the app's common dependencies once and keep the cache in
        // node_modules/.vite so subsequent Windows starts skip the full scan.
        warmup: {
            clientFiles: ['./src/main.jsx', './src/pages/Dashboard.jsx'],
        },
        proxy: {
            '/api': {
                target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8000',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, ''),
            },
        },
    },
    optimizeDeps: {
        include: [
            'react', 'react-dom/client', 'react-router-dom', 'lucide-react',
            'clsx', 'axios', 'framer-motion', 'recharts',
        ],
    },
})
