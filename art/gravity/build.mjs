import fs from 'node:fs'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = (file) => fs.readFileSync(file, 'utf8')
const font = 'node_modules/@fontsource-variable/inter-tight/'
const face = fs.readFileSync(font + 'files/inter-tight-latin-wght-normal.woff2').toString('base64')
const result = await build({
  entryPoints: ['main.js'],
  bundle: true,
  loader: { '.glsl': 'text' },
  write: false,
  minify: true,
  target: 'es2021',
})
const html =
  read('layout.html')
    .replace('FONTDATA', () => face)
    .replace('/*STYLE*/', () => read('style.css'))
    .replace('/*BUNDLE*/', () => result.outputFiles[0].text) +
  '\n<!--\n' +
  [read('../../LICENSE'), read('node_modules/three/LICENSE'), read(font + 'LICENSE')].join('\n') +
  '\n-->'
fs.mkdirSync('../../public/gravity', { recursive: true })
fs.writeFileSync('../../public/gravity/index.html', html)
console.log('Built Gravity · ' + Buffer.byteLength(html) + ' bytes')
