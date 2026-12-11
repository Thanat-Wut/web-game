import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { browserBoundary } from './boundary.ts'
export default defineConfig({
  plugins:[vue(), {name:'server-boundary',enforce:'pre',resolveId(id, importer) {
    if (!importer?.includes('node_modules')) browserBoundary(id)
    return null
  }}],
  server:{host:'127.0.0.1'}
})
