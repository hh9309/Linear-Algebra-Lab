import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 相对路径 base 同时兼容 GitHub Pages 项目站点与本地预览
export default defineConfig({
  base: '/Linear-Algebra-Lab/',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: false,
    sourcemap: false,
  },
})
