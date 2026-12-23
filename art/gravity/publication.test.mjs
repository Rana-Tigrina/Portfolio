import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { stops } from './studies/homecoming/motion.js'

const page = new URL('../../public/gravity/index.html', import.meta.url)
const html = readFileSync(page, 'utf8').split('<script>')[0]
const overview = html.match(/<dialog\b[^>]*>[\s\S]*?<\/dialog>/)?.[0] || ''

test('navigation groups chapters and the overview links every individual chapter', () => {
  const nav = html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0] || ''
  const routesFor = (area) => {
    const routes = [...area.matchAll(/data-stop="(\d+)"/g)].map((m) => Number(m[1]))
    return routes
  }
  assert.deepEqual(routesFor(nav), [0, 1, 4, 8, 9])
  assert.deepEqual(
    routesFor(overview),
    stops.map((_, i) => i),
  )
  assert.match(html, /<input [^>]*type="range"[^>]*aria-label="[^"]+"/)
  for (const pin of html.matchAll(/<button data-pin="[^"]+"[^>]*>/g)) {
    assert.match(pin[0], /aria-label="[^"]+"/)
  }
})

test('the initial HTML has a usable overview even if the renderer never runs', () => {
  assert.match(html, /<body class="flat">/)
  assert.match(overview, /<dialog [^>]* open>/)
  assert.doesNotMatch(overview, /<button(?![^>]*\bdisabled\b)/)
  assert.match(overview, /href="mailto:[^"]+"/)
  const resume = overview.match(/href="([^"]+\.pdf)" download/)?.[1]
  assert.ok(resume)
  assert.equal(readFileSync(new URL(resume, page)).subarray(0, 5).toString(), '%PDF-')
  const repositories = [...overview.matchAll(/href="(https:\/\/github.com\/[^/"]+\/[^/"]+)"/g)]
  assert.equal(repositories.length, 3)
  for (const [, url] of repositories) assert.equal(html.split(`href="${url}"`).length - 1, 2)
})

test('chapter artwork resolves locally without runtime font or image requests', () => {
  assert.doesNotMatch(html, /FONTDATA|DISPLAYFACE|DISPLAYITALIC|KITEDATA|<!--ENGRAVINGS-->|<!--KITE-->/)
  assert.equal(html.match(/data:font\/woff2;base64,/g)?.length, 3)
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1])
  assert.equal(new Set(ids).size, ids.length)
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id)
})

function luminance(hex) {
  const channels = hex.match(/[a-f\d]{2}/gi).map((component) => {
    const value = parseInt(component, 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
}

test('the solid foreground and background pairs meet the normal text contrast threshold', () => {
  const tokens = [...html.matchAll(/--(ink|paper|accent):\s*(#[a-f0-9]{6});/gi)]
  const colors = Object.fromEntries(tokens.map(([, name, value]) => [name, value]))
  const accents = new Set(tokens.filter(([, name]) => name === 'accent').map(([, , v]) => v))
  assert.equal(accents.size, 2)
  const [day, night] = accents
  for (const [a, b] of [
    [colors.paper, colors.ink],
    [colors.paper, day],
    [colors.ink, night],
  ]) {
    const [dark, light] = [a, b].map(luminance).sort((x, y) => x - y)
    assert.ok((light + 0.05) / (dark + 0.05) >= 4.5, a + ' and ' + b)
  }
})

test('recruiters can find the results and both publication links in either viewing mode', () => {
  const tour = html.split('<main>')[1].split('</main>')[0]
  for (const area of [tour, overview]) {
    for (const fact of [
      '₹750',
      '956 of 1,000',
      'flat-$15 benchmark',
      '493',
      'BioClinicalBERT extracted symptoms',
      'Zoho, Teams and SharePoint',
      'IIT Madras',
    ]) {
      assert.ok(area.replace(/<[^>]*>/g, '').includes(fact), fact)
    }
    assert.doesNotMatch(area, /(?:65|90|91)%/)
    assert.match(area, /Gemma.*(?:clinical|SOAP) notes|SOAP notes with Gemma/)
    assert.match(area, /https:\/\/ieeexplore\.ieee\.org\/document\/11735829/)
    assert.match(area, /https:\/\/doi\.org\/10\.1201\/9781003731689-3/)
  }
  const intro = tour.match(/<section id="intro">([\s\S]*?)<\/section>/)[1]
  assert.doesNotMatch(intro, /Uncia|65%/)
  assert.match(intro, /multi-agent systems.*RAG pipelines.*Python and LangGraph/)
  assert.match(intro, /href="Munawwar-Malook.pdf" download/)
  assert.match(intro, /href="https:\/\/github.com\/Rana-Tigrina"/)
  assert.match(overview, /agent_validation\/README.md/)
  // One primary action starts the tour. The existing footer button then
  // becomes its pause/resume control, with no duplicate permanent player.
  assert.match(intro, /<button [^>]*data-stop="1">Play tour /)
  assert.equal((tour.match(/Play tour <span class="runtime">· 45s/g) || []).length, 1)
  assert.ok(tour.includes('id="cue"'))
  assert.ok(tour.includes('class="pause-icon"'))
  assert.ok(tour.includes('<div id="track" hidden>'))
  assert.ok(!tour.includes('<output'))
  assert.doesNotMatch(tour, /id="play"/)
})

test('the social preview points to a published JPEG', () => {
  const image = html.match(/property="og:image" content="https:\/\/munawwar-malook\.vercel\.app\/gravity\/([^"]+)"/)?.[1]
  assert.ok(image)
  const bytes = readFileSync(new URL(image, page))
  assert.deepEqual([...bytes.subarray(0, 3)], [255, 216, 255])
  assert.match(html, /property="og:image:alt" content="[^"]+"/)
})

test('the production shell keeps the offline content and loads the same engine', () => {
  const site = readFileSync(new URL('home.html', page), 'utf8')
  const offline = readFileSync(page, 'utf8')
  const body = (text) => text.slice(text.indexOf('<body'), text.indexOf('</dialog>'))
  assert.equal(body(site), body(offline))
  const paths = [...site.matchAll(/rel="preload" href="(\/gravity\/assets\/[^"]+)"/g)].map((m) => m[1])
  assert.equal(paths.length, 4)
  for (const path of paths) {
    assert.match(path, /-[0-9a-f]{16}\.(js|woff2)$/)
    const bytes = readFileSync(new URL(path.slice('/gravity/'.length), page))
    assert.ok(offline.includes(bytes.toString(path.endsWith('.js') ? 'utf8' : 'base64')))
    assert.equal(site.split(path).length, 3)
  }
  assert.ok(Buffer.byteLength(site) < Buffer.byteLength(offline) / 10)
})

test('the live and offline pages identify the same person and indexable production URL', () => {
  const url = 'https://munawwar-malook.vercel.app/'
  for (const file of ['home.html', 'index.html']) {
    const site = readFileSync(new URL(file, page), 'utf8').split('</head>')[0]
    assert.equal(site.match(/<link rel="canonical" href="([^"]+)"/)?.[1], url)
    assert.equal(site.match(/<meta property="og:url" content="([^"]+)"/)?.[1], url)
    assert.match(site, /<title>Munawwar Malook .*AI Engineer/)
    assert.doesNotMatch(site, /noindex/i)
    const graph = JSON.parse(site.split('<script type="application/ld+json">')[1].split('</script>')[0])['@graph']
    const profile = graph.find(node => node['@type'] === 'ProfilePage')
    const person = graph.find(node => node['@type'] === 'Person')
    assert.equal(profile.url, url)
    assert.equal(profile.mainEntity['@id'], person['@id'])
    assert.equal(person.name, 'Munawwar Malook')
    for (const link of person.sameAs) assert.ok(overview.includes('href="' + link + '"'))
  }
})

test('the first frame is selected before Overview can paint, with both camera views available', () => {
  const live = readFileSync(new URL('home.html', page), 'utf8')
  for (const text of [live, html]) {
    const startup = text.indexOf('<script data-startup>')
    assert.ok(startup > text.indexOf('</main>') && startup < text.indexOf('<dialog'))
    assert.ok(text.includes(".starting:not(.paused) #index"))
    assert.ok(text.includes("body.classList.replace('flat', 'starting')"))
    assert.ok(!/GATE_(wide|tall)|\/\*FIRST_FRAME\*\//.test(text))
  }
  for (const size of ['wide', 'tall']) {
    const path = live.match(new RegExp('assets/gate-' + size + '-[0-9a-f]{16}[.]webp'))?.[0]
    assert.ok(path)
    const bytes = readFileSync(new URL(path, page))
    assert.ok(html.includes('data:image/webp;base64,' + bytes.toString('base64')))
  }
})

test('the opening names the role, gives the tour length and keeps motion controls in Chapters', () => {
  const tour = html.split('<main>')[1].split('</main>')[0]
  const intro = tour.match(/<section id="intro">([\s\S]*?)<\/section>/)[1]
  assert.match(intro, /AI Engineer.*IIT Madras/)
  assert.match(tour, /id="chapters".*Chapters/)
  assert.match(tour, /id="overview".*Quick View/)
  assert.ok(!tour.includes('id="still"'))
  assert.match(overview, /id="still".*Reduce motion/)
  const duration = readFileSync(new URL('studies/homecoming/main.js', import.meta.url), 'utf8')
    .match(/const durations = (\[.*?\])/)[1]
  const seconds = Math.round(JSON.parse(duration).reduce((sum, leg) => sum + leg, 0))
  assert.ok(intro.includes('· ' + seconds + 's'))
})

test('each Quick View highlight has a matching entry on the same sheet', () => {
  const highlights = [...overview.matchAll(/data-jump="([^"]+)"><strong>([^<]+)<\/strong>/g)]
  assert.deepEqual(highlights.map(([, id, value]) => [id, value]), [
    ['bill', '₹750'], ['claims', '956'], ['research', '2'], ['roles', '3'],
  ])
  for (const [, id] of highlights) assert.equal(overview.split('data-overview="' + id + '"').length, 2)
})

test('every contact link offers the same address in Gmail, copy and the default email app', () => {
  for (const file of ['index.html', 'home.html']) {
    const site = readFileSync(new URL(file, page), 'utf8')
    const [content, panel] = site.split('<dialog id="contact-sheet"')
    const email = panel.match(/id="email-address">([^<]+)</)[1]
    const links = [...content.matchAll(/<a [^>]*data-email href="mailto:([^"]+)"/g)]
    assert.equal(links.length, 4)
    for (const [, recipient] of links) assert.equal(recipient, email)
    assert.ok(panel.includes('id="copy-email"'))
    assert.ok(panel.includes('href="mailto:' + email + '"'))
    const href = panel.match(/href="(https:\/\/mail\.google\.com\/[^"]+)"/)[1]
    const compose = new URL(href.replaceAll('&amp;', '&'))
    assert.equal(compose.searchParams.get('view'), 'cm')
    assert.equal(compose.searchParams.get('to'), email)
  }
})
