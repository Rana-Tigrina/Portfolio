import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const read = (file) => fs.readFileSync(file, 'utf8')
const font = '../../node_modules/@fontsource-variable/inter-tight/'
const face = fs.readFileSync(font + 'files/inter-tight-latin-wght-normal.woff2').toString('base64')
const result = await build({
  absWorkingDir: process.cwd(),
  entryPoints: ['main.js'],
  bundle: true,
  loader: { '.glsl': 'text' },
  write: false,
  minify: true,
  target: 'es2021',
})
const template = read('layout.html')
  .replace('<!--KITE-->', () => read('../../kite.svg'))
  .replace('KITEDATA', () =>
    Buffer.from(read('../../kite.svg').replace('currentColor', '#102d43')).toString('base64'),
  )
  .replace('<!--ENGRAVINGS-->', () => read('../../engravings.html'))
const bundle = result.outputFiles[0].text.replace(/[ \t]+$/gm, '')
const startup = read('startup.css')
const styles = () => read('../../style.css') + '\n' + read('interface.css')
const poster = (size) => fs.readFileSync('gate-' + size + '.webp')
const preview = (url) => startup.replace(/GATE_(wide|tall)/g, (_, size) => url(size))
const html =
  template
    .replace('DISPLAYFACE', () =>
      fs.readFileSync('../../type/fraunces-latin-400-normal.woff2').toString('base64'),
    )
    .replace('DISPLAYITALIC', () =>
      fs.readFileSync('../../type/fraunces-latin-400-italic.woff2').toString('base64'),
    )
    .replace('FONTDATA', () => face)
    .replace('/*STYLE*/', styles)
    .replace('/*FIRST_FRAME*/', () => preview(size => 'data:image/webp;base64,' + poster(size).toString('base64')))
    .replace('/*BUNDLE*/', () => bundle) +
  '\n<!--\n' +
  [
    read('../../../../LICENSE'),
    read('../../type/OFL.txt'),
    read('../../node_modules/three/LICENSE'),
    read(font + 'LICENSE'),
  ].join('\n') +
  '\n-->'
const site = '../../../../public/gravity'
export function publish() {
  fs.mkdirSync(site + '/assets', { recursive: true })
  fs.writeFileSync(site + '/index.html', html)
  // Keep HTML revalidatable. A content change gives each large resource
  // a new URL, so unchanged assets survive portfolio edits.
  function asset(name, ext, bytes) {
    const id = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
    const path = '/assets/' + name + '-' + id + '.' + ext
    fs.writeFileSync(site + path, bytes)
    return '/gravity' + path
  }
  const code = asset('homecoming', 'js', bundle)
  const fonts = {
    FONTDATA: asset('tight', 'woff2', Buffer.from(face, 'base64')),
    DISPLAYFACE: asset('fraunces', 'woff2', fs.readFileSync('../../type/fraunces-latin-400-normal.woff2')),
    DISPLAYITALIC: asset('italic', 'woff2', fs.readFileSync('../../type/fraunces-latin-400-italic.woff2')),
  }
  const hints = [
    '<link rel="preload" href="' + code + '" as="script" fetchpriority="high">',
    ...Object.values(fonts).map(
      (href) => '<link rel="preload" href="' + href + '" as="font" type="font/woff2" crossorigin>',
    ),
  ]
  const live =
    template
      .replace('<style>', hints.join('\n') + '\n<style>')
      .replace(/data:font\/woff2;base64,(FONTDATA|DISPLAYFACE|DISPLAYITALIC)/g, (_, id) => fonts[id])
      .replace('/*STYLE*/', styles)
      .replace('/*FIRST_FRAME*/', () => preview(size => asset('gate-' + size, 'webp', poster(size))))
      .replace('<script>/*BUNDLE*/</script>', '<script src="' + code + '"></script>') +
    html.slice(html.lastIndexOf('\n<!--\n'))
  fs.writeFileSync(site + '/home.html', live)
  console.log('Homecoming HTML', Buffer.byteLength(live), 'bytes with cacheable assets')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = '../../../../output/homecoming'
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(dir + '/index.html', html)
  fs.copyFileSync(site + '/Munawwar-Malook.pdf', dir + '/Munawwar-Malook.pdf')
}
