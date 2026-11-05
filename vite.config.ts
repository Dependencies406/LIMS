import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    pool: 'forks',
    // The full suite (4,900+ tests, real jsPDF + Sarabun renders) runs every
    // file at once; under that load a test that takes <1 s alone can pass
    // 5 s (the default) and fail the hosting predeploy `npm test`.
    testTimeout: 30000,
    hookTimeout: 30000,
    // One fork per CPU thread starves the main Vitest process, which then
    // reports '[vitest-worker]: Timeout calling "onTaskUpdate"' errors and
    // exits 1 even when every test passed. Half the threads avoids it.
    maxWorkers: '50%',
  },
})
