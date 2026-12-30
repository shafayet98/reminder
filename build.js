import { build } from 'esbuild'
import { copyFile, mkdir } from 'node:fs/promises'

await build({
  entryPoints: ['src/main.jsx'],
  bundle: true,
  minify: true,
  outdir: 'dist',
  external: ['/assets/*'],
})
await mkdir('dist/assets', { recursive: true })
for (const file of [
  'index.html',
  'assets/reminder-header.svg',
  'assets/reading.png',
  'assets/collecting.png',
  'assets/practice.png',
  'assets/stack-frame.png',
]) {
  await copyFile(file, 'dist/' + file)
}
