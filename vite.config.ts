import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// onnxruntime's bundle also pulls in its larger "asyncify" build, which the worker never loads.
// Leaving it out keeps every file under the 25 MiB limit of some static hosts.
const dropUnusedRuntime: Plugin = {
  name: 'drop-unused-runtime',
  generateBundle(_, bundle) {
    for (const file of Object.keys(bundle)) if (file.includes('.asyncify')) delete bundle[file]
  },
}

export default defineConfig({
  base: './', // so the built files can be served from any folder
  plugins: [react(), dropUnusedRuntime],
  worker: { format: 'es', plugins: () => [dropUnusedRuntime] },
  optimizeDeps: { exclude: ['onnxruntime-web'] },
})
