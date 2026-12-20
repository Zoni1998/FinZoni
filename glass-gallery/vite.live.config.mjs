import {defineConfig} from 'vite';
import tailwind from '@tailwindcss/vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({
 esbuild:{jsx:'automatic'},plugins:[tailwind()],base:'./',
 build:{outDir:'../finzoni-glass-live',emptyOutDir:true,cssCodeSplit:false,minify:'oxc',
  rolldownOptions:{input:fileURLToPath(new URL('./src/live.tsx',import.meta.url)),
   output:{entryFileNames:'controls.js',assetFileNames:'controls[extname]',inlineDynamicImports:true}}
 }
});
