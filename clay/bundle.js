// Package the production build as one offline document, with attribution intact.
import { readFileSync as read, writeFileSync as write } from 'node:fs'
const source = (p) => read(p, 'utf8')
const html = source('dist/index.html')
const asset = (ext) =>
  source(
    'dist/' +
      html.match(new RegExp('(?:src|href)="\\./([^"]+\\.' + ext + ')"'))[1],
  )
const glb = read('public/whale/Dafeiyu.glb').toString('base64')
const js = asset('js')
const courtPath = js.match(/sky-courts-[\w-]+\.glb/)?.[0]
if (!courtPath) throw Error('Missing court model URL')
const courts = read('dist/assets/' + courtPath).toString('base64')
const scripts = js
  .replace(courtPath, 'data:model/gltf-binary;base64,' + courts)
  .replace('./whale/Dafeiyu.glb', 'data:model/gltf-binary;base64,' + glb)
const licenses = ['three/LICENSE', 'gifenc/LICENSE.md']
  .map((p) => p + '\n' + source('node_modules/' + p))
  .join('\n')
const result = html
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(
    /<link rel="stylesheet"[^>]*>/,
    () => '<style>' + asset('css') + '</style>',
  )
  .replace(
    '</body>',
    () =>
      '<script type="module">' +
      scripts.replace(/<\/script/gi, '<\\/script') +
      '</script><!--\n' +
      licenses +
      '\n' +
      source('public/whale/LICENSE') +
      '\n--></body>',
  )
if (!result.includes(glb)) throw Error('Missing model')
write('dist/Clay-Isles.html', result)
