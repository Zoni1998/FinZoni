import { defineConfig } from 'vite';
import tailwind from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
export default defineConfig({
  esbuild:{jsx:"automatic"},
  plugins:[tailwind()], base:'./', resolve:{ alias:{'@':fileURLToPath(new URL('./src',import.meta.url))} },
  build:{outDir:'../laboratorio-vidro',emptyOutDir:true}
});
