import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages のリポジトリ名に合わせる
// 例: github.com/yourname/kanpo-simulator → base: '/kanpo-simulator/'
// リポジトリ名を変更した場合はここを書き換えてください
export default defineConfig({
  plugins: [react()],
  base: '/kanpo-simulator/',
})
