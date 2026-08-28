import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' —— 相对路径，可直接部署到 GitHub Pages 的任意子路径
// （user.github.io/<repo>/），也可本地双击 dist/index.html 打开
export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist', assetsInlineLimit: 4096 },
})
