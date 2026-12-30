// @vitest-environment node
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import * as library from '../../src/index'
import { componentCases, NOT_COMPONENTS, PAGE_FORMAT } from './cases'

const cases = componentCases(library)

describe('every component, drawn where there is no browser', () => {
  it('has no browser to lean on', () => {
    expect(typeof window).toBe('undefined')
    expect(typeof document).toBe('undefined')
  })

  it('has a case for every component the package exports', () => {
    const exported = Object.entries(library)
      .filter(
        ([name, value]) =>
          /^[A-Z]+[a-z]/.test(name) &&
          (typeof value === 'function' || typeof value === 'object') &&
          !NOT_COMPONENTS.includes(name),
      )
      .map(([name]) => name)

    expect(Object.keys(cases).sort()).toEqual(exported.sort())
  })

  it.each(Object.entries(cases))('draws %s', (_name, content) => {
    expect(() =>
      renderToString(
        <library.TuryProvider format={PAGE_FORMAT}>
          {content}
        </library.TuryProvider>,
      ),
    ).not.toThrow()
  })
})
