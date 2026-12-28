import { describe, expect, it } from 'vitest'

import {
  numericDateOrderOf,
  numericDatePatternOf,
  parseNumericDate,
  placeholderOfPattern,
} from './date-order'
import { formatDatePattern } from './date-pattern'

// The 3rd of April: day and month both fit 1–12, so a wrong order shows.
const APRIL_3 = new Date(2026, 3, 3)

const LOCALES = [
  { display: '04/03/2026', locale: 'en-US', pattern: 'MM/dd/yyyy' },
  { display: '03/04/2026', locale: 'en-GB', pattern: 'dd/MM/yyyy' },
  { display: '03/04/2026', locale: 'pt-BR', pattern: 'dd/MM/yyyy' },
  { display: '03.04.2026', locale: 'de-DE', pattern: 'dd.MM.yyyy' },
  { display: '2026/04/03', locale: 'ja', pattern: 'yyyy/MM/dd' },
]

describe('numericDatePatternOf', () => {
  it.each(LOCALES)('reads $locale as $pattern', ({ locale, pattern }) => {
    expect(numericDatePatternOf(locale)).toBe(pattern)
  })

  it.each(LOCALES)(
    'writes the 3rd of April in $locale as $display',
    ({ display, locale }) => {
      expect(
        formatDatePattern(APRIL_3, numericDatePatternOf(locale), { locale }),
      ).toBe(display)
    },
  )

  it('quotes a literal carrying letters so it prints as written', () => {
    const pattern = numericDatePatternOf('bg')

    expect(formatDatePattern(APRIL_3, pattern, { locale: 'bg' })).toBe(
      '03.04.2026\u202fг.',
    )
  })
})

describe('numericDateOrderOf', () => {
  it('puts the month first for en-US and the year first for ja', () => {
    expect(numericDateOrderOf('en-US')).toEqual(['month', 'day', 'year'])
    expect(numericDateOrderOf('ja')).toEqual(['year', 'month', 'day'])
  })
})

describe('parseNumericDate', () => {
  it.each(LOCALES)(
    'reads back what $locale displays',
    ({ display, locale }) => {
      expect(parseNumericDate(display, locale)).toEqual(APRIL_3)
    },
  )

  it.each(LOCALES)(
    'round-trips the 31st of December in $locale',
    ({ locale }) => {
      const date = new Date(2026, 11, 31)
      const text = formatDatePattern(date, numericDatePatternOf(locale), {
        locale,
      })

      expect(parseNumericDate(text, locale)).toEqual(date)
    },
  )

  it('reads one text as two dates in two locales', () => {
    expect(parseNumericDate('04/03/2026', 'en-US')).toEqual(APRIL_3)
    expect(parseNumericDate('04/03/2026', 'en-GB')).toEqual(
      new Date(2026, 2, 4),
    )
  })

  it('reads the locale digits back', () => {
    const text = formatDatePattern(APRIL_3, numericDatePatternOf('ar-EG'), {
      locale: 'ar-EG',
    })

    expect(text).not.toContain('2026')
    expect(parseNumericDate(text, 'ar-EG')).toEqual(APRIL_3)
  })

  it('refuses a day the month does not have', () => {
    expect(parseNumericDate('31/02/2026', 'pt-BR')).toBeNull()
    expect(parseNumericDate('02/31/2026', 'en-US')).toBeNull()
  })

  it('refuses text without three numbers', () => {
    expect(parseNumericDate('04/2026', 'en-US')).toBeNull()
    expect(parseNumericDate('', 'en-US')).toBeNull()
  })
})

describe('placeholderOfPattern', () => {
  it('lowers the tokens and drops the quotes', () => {
    expect(placeholderOfPattern('MM/dd/yyyy')).toBe('mm/dd/yyyy')
    expect(placeholderOfPattern("dd.MM.yyyy' г.'")).toBe('dd.mm.yyyy г.')
    expect(placeholderOfPattern("HH'h'mm, 'it''s'")).toBe("hhhmm, it's")
  })
})
