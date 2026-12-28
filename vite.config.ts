import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, esmExternalRequirePlugin, type Plugin } from 'vite'
import dts from 'vite-plugin-dts'

import manifest from './package.json' with { type: 'json' }

// What the package installs is left as an import: the app's bundler then keeps
// one copy of each and drops what no page uses.
const DEPENDENCIES = Object.keys(manifest.dependencies)

const PEERS = new Set([
  'tailwindcss',
  '@turystack/react-icons',
  '@turystack/react-hooks',
  '@turystack/react-i18n',
])

function isDependency(id: string): boolean {
  return DEPENDENCIES.some((name) => id === name || id.startsWith(`${name}/`))
}

const FONT_IMPORT = "@import '@fontsource-variable/geist';"

/**
 * The library build turns every font into text inside the stylesheet, which the
 * page then waits for even under a theme with its own font. Left as an import,
 * the app ships it as files, and the browser fetches only a font it draws.
 */
function fontAsImport(): Plugin {
  return {
    enforce: 'post',
    generateBundle(_, bundle) {
      const styles = bundle['index.css']

      if (styles?.type !== 'asset') {
        throw new Error('no index.css to add the font to')
      }

      styles.source = `${FONT_IMPORT}\n${String(styles.source)}`
    },
    name: 'font-as-import',
  }
}

export default defineConfig({
  build: {
    cssCodeSplit: false,
    lib: {
      cssFileName: 'index',
      entry: {
        'components/layout-skeleton/layout-skeleton.static': path.resolve(
          __dirname,
          'src/components/layout-skeleton/layout-skeleton.static.tsx',
        ),
        index: path.resolve(__dirname, 'src/index.ts'),
      },
      formats: ['es'],
    },
    rollupOptions: {
      external: (id) =>
        PEERS.has(id) || (!id.endsWith('.css') && isDependency(id)),
      output: {
        entryFileNames: '[name].js',
        // One file per module, so a page loads the components it draws.
        preserveModules: true,
        preserveModulesRoot: 'src',
      },
    },
  },
  plugins: [
    esmExternalRequirePlugin({
      external: [/^react(?:-dom)?(?:\/.*)?$/],
    }),
    react(),
    tailwindcss(),
    fontAsImport(),
    dts({
      // `.ts` as well as `.tsx`: tests sit beside the code they cover, and the
      // narrower glob was already shipping `phone-input.utils.test.d.ts` to
      // consumers. `tests/` has to go too — it is outside `src`, so including
      // it moved the declaration root up to the package and every `.d.ts`
      // landed under `dist/src/`, leaving `types: ./dist/index.d.ts` pointing
      // at nothing while the build still exited 0.
      exclude: ['**/*.test.ts', '**/*.test.tsx', 'tests/**'],
      tsconfigPath: './tsconfig.app.json',
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
