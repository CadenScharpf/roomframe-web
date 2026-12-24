import { execFileSync } from 'node:child_process'
import tailwind from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import react from '@vitejs/plugin-react'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  server: { host: '127.0.0.1', port: 3000 },
  plugins: [
    tailwind(),
    tanstackStart(),
    react(),
    nitro({ preset: 'node-server' }),
    {
      name: 'roomframe-guides',
      handleHotUpdate({ file }) {
        // Markdown and demo source are compiled into the same searchable index.
        if (/\/src\/(content\/.*\.md|demo\/(poll|buzzer)\.ts)$/.test(file.replaceAll('\\', '/'))) {
          execFileSync(process.execPath, ['scripts/build-docs.mjs'])
        }
      },
    },
  ],
})
