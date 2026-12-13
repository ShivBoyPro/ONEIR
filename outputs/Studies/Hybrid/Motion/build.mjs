import {build} from 'esbuild'
import tailwind from '@tailwindcss/postcss'
import postcss from 'postcss'
import fs from 'node:fs'
import path from 'node:path'
const read=f=>fs.readFileSync(f,'utf8')
const target='../../site/motion'
fs.mkdirSync(target,{recursive:true})
const {css}=await postcss([tailwind()]).process(read('globals.css'),{from:path.resolve('globals.css')})
fs.writeFileSync(target+'/style.css',css+'\n'+read('cine/labels.css'))
fs.copyFileSync('../../public/inter.woff2',target+'/inter.woff2')
await build({entryPoints:['main.tsx'],alias:{'@':process.cwd()},jsx:'automatic',bundle:true,minify:true,legalComments:'eof',outfile:target+'/explore.js',define:{'process.env.NODE_ENV':'"production"'}})
fs.copyFileSync('index.html',target+'/index.html')
for(const file of ['inter-LICENSE','MOTION-LICENCE.md','cine/vendor/LICENSE-three.txt'])fs.copyFileSync(file,target+'/'+path.basename(file))
