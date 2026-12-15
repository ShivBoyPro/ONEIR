import {copyFile, mkdir, readdir, readFile, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(here, '../captures/cloudflare-pages')
const studies = path.resolve(here, '../../..')
await mkdir(out, {recursive: true})

// Only publish the browser-local fictional archive and its runtime assets.
const files = [
  ['archive.css', 'archive.css'],
  ['materials.css', 'materials.css'],
  ['matte-grain.png', 'matte-grain.png'],
  ['../captures/archive.js', 'archive.js'],
  ['../../../public/style.css', 'style.css'],
  ['../../../public/inter.woff2', 'inter.woff2'],
  ['../../../Hybrid/Motion/inter-LICENSE', 'inter-LICENSE.txt'],
  ['../../../Hybrid/Motion/MOTION-LICENCE.md', 'MOTION-LICENSE.md'],
  ['../../../Hybrid/Motion/cine/vendor/LICENSE-three.txt', 'THREE-LICENSE.txt'],
]
const expected = new Set([...files.map(([, name]) => name), 'index.html', '_headers'])
for (const entry of await readdir(out, {withFileTypes: true})) {
  if (!expected.has(entry.name) || !entry.isFile()) {
    throw new Error(`Unexpected deployment entry: ${entry.name}`)
  }
}
for (const [source, name] of files) {
  await copyFile(path.join(here, source), path.join(out, name))
}
const html = await readFile(path.join(here, 'index.html'), 'utf8')
await writeFile(path.join(out, 'index.html'), html
  .replace('../../../public/style.css', './style.css')
  .replace('../captures/archive.js', './archive.js'))
await writeFile(path.join(out, '_headers'), '/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n')
console.log(path.relative(studies, out))
