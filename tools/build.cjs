const fs = require('fs'),
  esbuild = require('esbuild')
const get = (f) => fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')
let fontCss = ''
for (let [f, w] of [
  ['alegreya', 600],
  ['manrope', 600],
  ['manrope', 800],
]) {
  for (let group of ['latin-ext', 'latin']) {
    const data = fs.readFileSync(`node_modules/@fontsource/${f}/files/${f}-${group}-${w}-normal.woff2`)
    fontCss += `@font-face{font-family:${f};font-weight:${w};src:url(data:font/woff2;base64,${data.toString('base64')}) format('woff2');font-display:swap;unicode-range:${group === 'latin' ? 'U+0000-00FF,U+2000-206F,U+20AC,U+2190-21FF' : 'U+0100-024F,U+1E00-1EFF'}}\n`
  }
}
let code = esbuild.buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  loader: { '.mesh': 'binary' },
  format: 'iife',
  minify: true,
  write: false,
  legalComments: 'none',
  target: 'es2020',
}).outputFiles[0].text
const rights = ['three', '@fontsource/alegreya', '@fontsource/manrope']
  .map((x) => x + '\n' + get('node_modules/' + x + '/LICENSE'))
  .join('\n\n')
let html = get('src/ui/template.html')
  .replace('/*STYLE*/', () => fontCss + get('src/ui/style.css'))
  .replace('/*CODE*/', () => code.replace(/<\/script/gi, '<\\/script'))
html = html.replace(
  '</body>',
  '<template id="licencje"><pre>' +
    rights.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
    '</pre></template></body>'
)
html = html.replace(
  '<script>',
  `<script>window.addEventListener("error",function(e){let s=document.querySelector('#status');if(s)s.innerText="Gra wymaga obsługi WebGL 2. Otwórz plik w aktualnej przeglądarce z włączonym przyspieszeniem grafiki. "+e.message});</script><script>`
)
if (process.argv.includes('--check')) {
  if (get('index.html').replaceAll('\r\n', '\n') !== html.replaceAll('\r\n', '\n')) {
    throw Error('Plik index.html jest nieaktualny. Uruchom npm run build.')
  }
  console.log('index.html jest zgodny ze źródłami')
} else {
  fs.writeFileSync('index.html', html)
  console.log('index.html', Buffer.byteLength(html), 'B')
}
