import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it } from 'vitest'

import { Button, Checkbox, PasswordInput, Switch, Tabs } from '../src/index'

/*
 * jsdom applies no stylesheet and evaluates no `pointer` media query, so the
 * 44px area itself is measured in a browser (the showcase, under a touch
 * emulation). What can break here is the binding: the coarse-pointer rules
 * name controls by their slot class, and a slot renamed in a component would
 * silently drop its hit area. This holds the two ends together.
 */

const HIT_AREA_SLOTS = [
  'button',
  'switch-root',
  'checkbox-box',
  'radio-control',
  'segmented-control-segment',
  'tabs-trigger',
  'color-scheme-switcher-option',
  'password-input-toggle',
  'select-clear-trigger',
  'accordion-trigger',
  'collapsible-trigger',
  'breadcrumb-link',
  'page-header-back',
  'tag-remove',
  'anchor-nav-link',
  'pagination-page-button',
]

/*
 * An ::after cannot lend room a neighbour also claims, so controls set side
 * by side take a real 44px box instead: each of these slots is resized or
 * respaced on a coarse pointer, and each must still be painted.
 */
const SPACED_SLOTS = [
  'color-scheme-switcher-root',
  'color-scheme-switcher-option',
  'segmented-control-segment',
  'pagination-controls',
  'pagination-pages',
  'checkbox-root',
  'radio-root',
  'switch-wrapper',
  'anchor-nav-link',
  'rich-text-input-tool',
]

const componentSource = Object.values(
  import.meta.glob<string>(
    ['../src/components/**/*.{ts,tsx}', '!../src/components/**/*.test.tsx'],
    {
      eager: true,
      import: 'default',
      query: '?raw',
    },
  ),
).join('\n')

// Read from disk, not imported: vitest hands a stylesheet import back empty.
// The built-in is named through a variable because this program is typed for
// the browser and does not load node's types.
const nodeFs = 'node:fs'
let block = ''

beforeAll(async () => {
  const fs: { readFileSync(path: string, encoding: 'utf8'): string } =
    await import(/* @vite-ignore */ nodeFs)
  const css = fs.readFileSync(
    new URL('../src/index.css', `file://${expect.getState().testPath}`)
      .pathname,
    'utf8',
  )
  const start = css.indexOf('@media (pointer: coarse)')
  let depth = 0

  for (let index = css.indexOf('{', start); index < css.length; index++) {
    if (css[index] === '{') {
      depth++
    } else if (css[index] === '}') {
      depth--
      if (depth === 0) {
        block = css.slice(start, index + 1)
        break
      }
    }
  }
})

function hitAreaSelectors() {
  const afterRule = block.slice(0, block.indexOf('::after'))
  const selectors = afterRule.slice(afterRule.lastIndexOf(':is('))

  return Array.from(
    selectors.matchAll(/\.([a-z][a-z-]+)/g),
    (match) => match[1],
  )
}

describe('coarse-pointer hit area', () => {
  it('grows the area by a centred ::after, never shrinking a larger control', () => {
    expect(block).toMatch(
      /::after\s*\{[^}]*content:\s*"";[^}]*position:\s*absolute;[^}]*inset:\s*min\(0px,\s*calc\(\(100% - 2\.75rem\) \/ 2\)\);/,
    )
  })

  it('names every control it promises, and positions each one it grows', () => {
    expect(hitAreaSelectors()).toEqual(HIT_AREA_SLOTS)

    const positioned = block.slice(0, block.indexOf('position: relative'))
    expect(
      Array.from(positioned.matchAll(/\.([a-z][a-z-]+)/g), (match) => match[1]),
    ).toEqual(HIT_AREA_SLOTS)
    expect(block).toContain('[data-slot="disabled-reason"]')
    expect(block).toMatch(
      /:is\(\.input-field,\s*\.select-trigger\)\s*\{\s*min-height:\s*2\.75rem;/,
    )
    expect(block).toMatch(
      /\.number-input-group\s*\{\s*min-height:\s*calc\(2\.75rem \+ 2px\);/,
    )
    expect(block).toMatch(
      /\.number-input-step-button\s*\{\s*min-width:\s*2\.75rem !important;/,
    )
    expect(block).toMatch(
      /\.number-input-field\s*\{\s*min-width:\s*2\.75rem !important;/,
    )
    expect(block).toMatch(
      /\.badge-root:has\(\.tag-remove\)\s*\{\s*overflow:\s*visible !important;/,
    )
  })

  it('gives side-by-side controls a 44px box of their own', () => {
    expect(block).toMatch(
      /\.color-scheme-switcher-option\s*\{\s*width:\s*2\.75rem !important;\s*height:\s*2\.75rem !important;/,
    )
    expect(block).toMatch(
      /\.segmented-control-segment\s*\{\s*min-width:\s*2\.75rem !important;/,
    )
    expect(block).toMatch(
      /\.pagination-controls,\s*\.pagination-pages\s*\{\s*column-gap:\s*0\.5rem !important;/,
    )
    expect(block).toMatch(
      /:is\(\.checkbox-root, \.radio-root, \.switch-wrapper\)\s*\{\s*min-height:\s*2\.75rem;/,
    )
    expect(block).toMatch(
      /\.anchor-nav-link\s*\{\s*padding-block:\s*0\.75rem !important;/,
    )
    // A link set apart grows; one inside a sentence keeps the line's height.
    expect(block).toMatch(
      /\.button:is\(\[data-variant="link"\], \[data-variant="link-muted"\]\):not\(\s*:where\(p, \.typography\) \.button\s*\)\s*\{\s*min-height:\s*2\.75rem;/,
    )
  })

  it.each(SPACED_SLOTS)('binds spaced .%s to a slot a component still paints', (slot) => {
    expect(componentSource).toMatch(new RegExp(`['"\\s]${slot}[\\s'"]`))
  })

  it.each(HIT_AREA_SLOTS)('binds .%s to a slot a component still paints', (slot) => {
    expect(componentSource).toMatch(new RegExp(`['"\\s]${slot}[\\s'"]`))
  })

  it('reaches the rendered controls through those slots', () => {
    render(
      <>
        <Button ariaLabel="Close" size="icon-xs" />
        <Button variant="link">Terms</Button>
        <Switch label="Audit log" />
        <Checkbox label="Archive" />
        <PasswordInput ariaLabel="Password" />
        <Tabs defaultValue="a">
          <Tabs.List>
            <Tabs.Trigger value="a">A</Tabs.Trigger>
          </Tabs.List>
        </Tabs>
      </>,
    )

    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('button')
    expect(screen.getByRole('button', { name: 'Terms' })).toHaveClass('button')
    expect(screen.getByRole('switch')).toHaveClass('switch-root')
    expect(screen.getByRole('checkbox')).toHaveClass('checkbox-box')
    expect(screen.getByRole('tab', { name: 'A' })).toHaveClass('tabs-trigger')
    expect(
      screen.getByRole('button', { name: /show password/i }),
    ).toHaveClass('password-input-toggle')
  })
})
