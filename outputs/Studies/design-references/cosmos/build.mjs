import { build } from '../../Hybrid/Motion/node_modules/esbuild/lib/main.js'
import { fileURLToPath } from 'node:url'

const motionRoot = fileURLToPath(new URL('../../Hybrid/Motion/', import.meta.url))
await build({
  entryPoints: ['study.tsx'], outfile: 'captures/study.js', bundle: true,
  jsx: 'automatic', alias: {'@': motionRoot},
  nodePaths: [motionRoot + 'node_modules'],
  define: {'process.env.NODE_ENV': '"production"'},
})
