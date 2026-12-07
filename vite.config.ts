import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Firebase settings come only from .env (see src/config/firebase.ts).
// `npm run dev` and `npm run build` stop if any of these is missing or empty.
const REQUIRED_ENV = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
]

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Vitest (npm test) also reads this file; it skips the check.
  if (!process.env.VITEST) {
    const env = loadEnv(mode, process.cwd())
    const missing = REQUIRED_ENV.filter((key) => !env[key]?.trim())
    if (missing.length > 0) {
      throw new Error(`Missing in .env: ${missing.join(', ')}`)
    }
  }

  return {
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
  }
})
