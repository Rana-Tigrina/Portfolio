import fs from 'node:fs'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dest = '../../public/press/'
const legacy = process.argv.includes('--v5')
const src = legacy ? '' : 'river/'
const output = process.argv.slice(2).find((arg) => arg !== '--v5')

const read = (path) => fs.readFileSync(path, 'utf8')
const data = (path, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(path).toString('base64')
const font = 'node_modules/@fontsource-variable/inter-tight/'
const code = (
  await build({
    absWorkingDir: process.cwd(),
    entryPoints: [src + 'main.js'],
    bundle: true,
    minify: true,
    write: false,
    target: 'es2021',
  })
).outputFiles[0].text
const page = read(src + 'layout.html')
  .replace('FONTDATA', data(font + 'files/inter-tight-latin-wght-normal.woff2', 'font/woff2'))
  .replace('/*STYLE*/', () => read(src + 'style.css'))
  .replace('/*BUNDLE*/', () =>
    legacy
      ? code.replace('"_PRESS_GLB_"', () => JSON.stringify(data('assembly.glb', 'model/gltf-binary')))
      : code,
  )
const html = page + '\n<!--\n' + read('node_modules/three/LICENSE') + '\n' + read(font + 'LICENSE') + '\n-->'
fs.mkdirSync(dest, { recursive: true })
fs.writeFileSync(dest + 'index.html', html)
if (output) fs.writeFileSync(output, html)
console.log('Built', Buffer.byteLength(html), 'bytes')
