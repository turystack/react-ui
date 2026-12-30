/// <reference types="node" />
import { execFile } from 'node:child_process'
import path from 'node:path'
import { promisify } from 'node:util'

import { act } from '@testing-library/react'
import type { ReactElement } from 'react'
import { hydrateRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import * as library from '../../src/index'
import { componentCases, PAGE_FORMAT } from './cases'

const SCHEME_KEY = 'turystack-color-scheme'

type Visit = {
  isPhone?: boolean
  prefersDark?: boolean
  stored?: string
}

const cases = componentCases(library)
let drawn: Record<string, string> = {}
let app: Root | undefined

beforeAll(async () => {
  // The ScrollArea reads it once it has settled, and jsdom has none.
  Element.prototype.getAnimations ??= () => []
  // Another process: this one has a window, and a server has none.
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [path.resolve('tests/server/draw-page.mjs')],
    {
      maxBuffer: 64 * 1024 * 1024,
    },
  )

  drawn = JSON.parse(stdout)
}, 60_000)

afterEach(async () => {
  await act(async () => app?.unmount())
  app = undefined
  vi.restoreAllMocks()
  localStorage.clear()
  document.body.innerHTML = ''
  document.documentElement.className = ''
  delete document.documentElement.dataset.colorScheme
})

/** Opens what the server drew for `name`, and reports what did not match. */
async function open(
  name: string,
  content: ReactElement = cases[name],
  { isPhone = false, prefersDark = false, stored }: Visit = {},
) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) => ({
    addEventListener: () => {},
    matches: query.includes('prefers-color-scheme')
      ? prefersDark
      : query.includes('max-width') && isPhone,
    removeEventListener: () => {},
  }) as unknown as MediaQueryList)
  // The page's parser reads `muted` into the property; jsdom has no player to do it.
  vi.spyOn(HTMLMediaElement.prototype, 'muted', 'get').mockReturnValue(true)

  if (stored) {
    localStorage.setItem(SCHEME_KEY, stored)
  }

  const root = document.createElement('div')

  root.innerHTML = drawn[name]
  document.body.append(root)

  const mismatches: string[] = []
  const complaints = vi.spyOn(console, 'error').mockImplementation(() => {})

  await act(async () => {
    app = hydrateRoot(
      root,
      <library.TuryProvider format={PAGE_FORMAT}>{content}</library.TuryProvider>,
      {
        onRecoverableError: (error) => mismatches.push(String(error)),
      },
    )
  })

  return {
    mismatches: [
      ...mismatches,
      ...complaints.mock.calls
        .map((call) => call.map(String).join(' '))
        .filter((text) => /hydrat|did not match|didn't match/i.test(text)),
    ],
    root,
  }
}

describe('a page drawn on a server, taken over by a browser', () => {
  it.each(Object.keys(cases))('is the same %s on both sides', async (name) => {
    const { mismatches } = await open(name)

    expect(drawn[name]).toBeTypeOf('string')
    expect(mismatches).toEqual([])
  })

  it.each([
    [undefined, false, 'light'],
    [undefined, true, 'dark'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['system', false, 'light'],
    ['system', true, 'dark'],
  ])('with the scheme %s kept and a device in the dark: %s, it is %s', async (stored, prefersDark, scheme) => {
    const { mismatches, root } = await open(
      'ColorSchemeSwitcher',
      cases.ColorSchemeSwitcher,
      {
        prefersDark,
        stored,
      },
    )

    expect(mismatches).toEqual([])
    expect(document.documentElement).toHaveAttribute(
      'data-color-scheme',
      scheme,
    )
    // The choice reaches what is drawn from it, not only the page's class.
    expect(root.querySelector('[aria-checked="true"]')).toHaveAttribute(
      'aria-label',
      expect.stringMatching(new RegExp(stored ?? 'system', 'i')),
    )
  })

  it('on a phone, with a sidebar', async () => {
    const { mismatches, root } = await open('Layout', cases.Layout, {
      isPhone: true,
    })

    expect(mismatches).toEqual([])
    // The rail of a computer is gone: the browser did find out it is a phone.
    expect(drawn.Layout).toContain('data-slot="sidebar"')
    expect(root.querySelector('[data-slot="sidebar"]')).toBeNull()
  })

  it('reports a difference when there is one', async () => {
    const { mismatches } = await open(
      'Badge',
      <library.Badge>Another page</library.Badge>,
    )

    expect(mismatches).not.toEqual([])
  })
})
