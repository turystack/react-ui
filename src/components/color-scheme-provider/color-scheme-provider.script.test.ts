import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { colorSchemeScript } from './color-scheme-provider.script'
import type { ColorScheme } from './color-scheme-provider.types'

const STORAGE_KEY = 'turystack-color-scheme'

type Paint = (...values: string[]) => void

/** The function the script is the text of, and the values it is called with. */
function functionOf(defaultColorScheme?: ColorScheme) {
  const textOf = Function.prototype.toString
  let paint: Paint | undefined

  // Put back below: it is where the page's function becomes text.
  Function.prototype.toString = function (this: Paint) {
    if (this.name === 'paintColorScheme') {
      paint = this
    }

    return textOf.call(this)
  }

  try {
    const script = colorSchemeScript({ defaultColorScheme })
    const values = script.slice(script.lastIndexOf('})(') + 3, -1)

    return () => paint?.(...(JSON.parse(`[${values}]`) as string[]))
  } finally {
    Function.prototype.toString = textOf
  }
}

function deviceInTheDark(matches: boolean) {
  vi.spyOn(window, 'matchMedia').mockReturnValue({
    matches,
  } as MediaQueryList)
}

function painted() {
  return {
    classes: [...document.documentElement.classList],
    scheme: document.documentElement.dataset.colorScheme,
  }
}

// As text it proves it stands on its own in the page; called, the same run is
// the module's own code, and its coverage counts.
describe.each([
  ['as the text the page runs', 'text'],
  ['as the function the text is made of', 'function'],
])('colorSchemeScript, %s', (_name, form) => {
  function run(defaultColorScheme?: ColorScheme) {
    if (form === 'function') {
      functionOf(defaultColorScheme)()
    } else {
      // biome-ignore lint/security/noGlobalEval: an inline script is text the page runs, and this is that text
      window.eval(colorSchemeScript({ defaultColorScheme }))
    }
  }

  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
    delete document.documentElement.dataset.colorScheme
  })

  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it.each([
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['system', false, 'light'],
    ['system', true, 'dark'],
    ['neon', true, 'dark'],
    [null, false, 'light'],
    [null, true, 'dark'],
  ])(
    'paints %s kept, on a dark device: %s, as %s',
    (stored, isDark, scheme) => {
      deviceInTheDark(isDark)

      if (stored) {
        localStorage.setItem(STORAGE_KEY, stored)
      }

      run()

      expect(painted()).toEqual({
        classes: [scheme],
        scheme,
      })
    },
  )

  it('starts on the default it was given, and still lets a choice win', () => {
    deviceInTheDark(false)
    run('dark')
    expect(painted().scheme).toBe('dark')

    document.documentElement.className = ''
    localStorage.setItem(STORAGE_KEY, 'light')
    run('dark')
    expect(painted()).toEqual({
      classes: ['light'],
      scheme: 'light',
    })
  })

  it('paints the default where the browser keeps nothing', () => {
    deviceInTheDark(true)
    const read = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError')
      })

    run('light')

    expect(read).toHaveBeenCalled()
    expect(painted().scheme).toBe('light')
  })
})

describe('colorSchemeScript', () => {
  it('follows the device when it is given no default', () => {
    expect(colorSchemeScript()).toBe(
      colorSchemeScript({ defaultColorScheme: 'system' }),
    )
  })

  it('lets no value close the script it is written into', () => {
    const script = colorSchemeScript({
      defaultColorScheme: '</script>' as ColorScheme,
    })

    expect(script).not.toContain('</script>')
  })
})
