import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Served from https://tyrinc.github.io/hardwoodlab/ on GitHub Pages.
  base: '/hardwoodlab/',
  plugins: [react()],
})
