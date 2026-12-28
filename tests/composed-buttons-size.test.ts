import { describe, expect, it } from 'vitest'

/**
 * A theme's `Button` default (TuryProvider `defaults={{ Button: { size } }}`)
 * reaches the Buttons a screen writes. A Button this package renders inside
 * its own components — a pagination step, a dialog footer, an empty state's
 * retry — is part of that component's design, so it always names its size
 * and never takes the theme's. This reads every component source and fails
 * on a composed Button with no `size`.
 */
const SOURCES = import.meta.glob<string>(
  [
    '../src/components/**/*.tsx',
    '!../src/components/**/*.test.tsx',
    '!../src/components/button/**',
  ],
  {
    eager: true,
    import: 'default',
    query: '?raw',
  },
)
const IMPORTS_BUTTON =
  /\b(Button|ComposedButton)\b[^}]*\} from '(@\/components\/button(\/button(\.composed)?)?|\.\.\/button\/button)'/u

/** Where the opening tag that starts at `from` ends, skipping `{…}` and strings. */
function tagEnd(text: string, from: number): number {
  let depth = 0
  for (let index = from; index < text.length; index++) {
    const character = text[index]
    if (character === '{') {
      depth++
    } else if (character === '}') {
      depth--
    } else if (depth === 0 && (character === '"' || character === "'")) {
      index = text.indexOf(character, index + 1)
    } else if (depth === 0 && character === '>') {
      return index
    }
  }
  return text.length
}

function unsizedComposedButtons(text: string): number[] {
  const importsButton = IMPORTS_BUTTON.test(text)
  if (!importsButton) {
    return []
  }
  const lines: number[] = []
  for (const match of text.matchAll(/<(Button|ComposedButton)\b/gu)) {
    const start = (match.index ?? 0) + match[0].length
    const attributes = text.slice(start, tagEnd(text, start))
    const namesSize = /(^|\s)size=/u.test(attributes)
    if (!namesSize) {
      lines.push(text.slice(0, match.index).split('\n').length)
    }
  }
  return lines
}

describe('Buttons composed inside components', () => {
  it('always name their size, so a theme Button default never resizes them', () => {
    const unsized = Object.entries(SOURCES).flatMap(([path, text]) =>
      unsizedComposedButtons(text).map((line) => `${path}:${line}`),
    )

    // The glob really read the components, Button's composers among them.
    expect(Object.keys(SOURCES).length).toBeGreaterThan(100)

    expect(unsized).toEqual([])
  })

  it('spots a composed Button with no size', () => {
    const text = `import { Button } from '@/components/button'
const a = <Button onClick={() => go()} variant="ghost">Go</Button>
const b = <Button size="sm">Ok</Button>`

    expect(unsizedComposedButtons(text)).toEqual([
      2,
    ])
  })
})
