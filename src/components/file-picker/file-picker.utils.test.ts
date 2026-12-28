import { describe, expect, it } from 'vitest'

import { acceptTokens, matchesAccept } from './file-picker.utils'

function file(name: string, type = '') {
  return new File(['x'], name, {
    type,
  })
}

describe('acceptTokens', () => {
  it('splits, trims and lowercases the list', () => {
    expect(acceptTokens(' image/*, .PDF ,,')).toEqual(['image/*', '.pdf'])
  })

  it('reads no list as no tokens', () => {
    expect(acceptTokens(undefined)).toEqual([])
  })
})

describe('matchesAccept', () => {
  it('accepts anything when there is no list', () => {
    expect(matchesAccept(file('a.exe'), undefined)).toBe(true)
  })

  it('matches an extension against the name, ignoring case', () => {
    expect(matchesAccept(file('Report.PDF'), '.pdf')).toBe(true)
    expect(matchesAccept(file('report.pdf.exe'), '.pdf')).toBe(false)
  })

  it('matches an exact MIME type against the declared type', () => {
    expect(matchesAccept(file('a.png', 'image/png'), 'image/png')).toBe(true)
    expect(matchesAccept(file('a.jpg', 'image/jpeg'), 'image/png')).toBe(false)
  })

  it('matches a wildcard against the first half of the type', () => {
    expect(matchesAccept(file('a.webp', 'image/webp'), 'image/*')).toBe(true)
    expect(matchesAccept(file('a.pdf', 'application/pdf'), 'image/*')).toBe(
      false,
    )
  })

  it('refuses a file with no declared type against a MIME-only list', () => {
    expect(matchesAccept(file('a.png'), 'image/png')).toBe(false)
  })
})
