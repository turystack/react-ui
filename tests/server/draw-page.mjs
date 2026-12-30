/**
 * What a server answers, drawn by a process that never had a window: every
 * component of `cases.tsx` inside a TuryProvider, as JSON on the output.
 *
 *     node tests/server/draw-page.mjs
 */
import path from 'node:path'
import process from 'node:process'

import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

const ROOT = path.resolve(import.meta.dirname, '../..')

const server = await createServer({
  appType: 'custom',
  configFile: path.join(ROOT, 'vitest.config.ts'),
  logLevel: 'error',
  root: ROOT,
  server: {
    hmr: false,
    middlewareMode: true,
    watch: null,
    ws: false,
  },
})

const ui = await server.ssrLoadModule('/src/index.ts')
const { componentCases, PAGE_FORMAT } = await server.ssrLoadModule(
  '/tests/server/cases.tsx',
)
const cases = Object.entries(componentCases(ui))

const draw = () =>
  cases.map(([name, content]) => [
    name,
    renderToString(
      createElement(
        ui.TuryProvider,
        {
          format: PAGE_FORMAT,
        },
        content,
      ),
    ),
  ])

// A part loaded on demand is only there after somebody asked for it. A server
// waits for it as it streams; here the second drawing is the one that has it.
draw()
await server.ssrLoadModule('/src/components/phone-input/phone-input.flag.tsx')
await new Promise((resolve) => setTimeout(resolve, 100))

process.stdout.write(JSON.stringify(Object.fromEntries(draw())))
await server.close()
