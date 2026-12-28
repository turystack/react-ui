import { describe, expect, it } from 'vitest'

import { formatDatePattern } from './date-pattern'

const SEPTEMBER = new Date('2026-09-29T15:30:05.000Z')

const UTC = {
  timeZone: 'UTC',
}

describe('formatDatePattern', () => {
  it('takes every word from Intl in the locale', () => {
    expect(
      formatDatePattern(SEPTEMBER, 'EEE d MMM yyyy', {
        ...UTC,
        locale: 'en-GB',
      }),
    ).toBe('Tue 29 Sept 2026')
    expect(
      formatDatePattern(SEPTEMBER, 'EEE d MMM yyyy', {
        ...UTC,
        locale: 'en-US',
      }),
    ).toBe('Tue 29 Sep 2026')
  })

  it('pads the numeric tokens', () => {
    expect(
      formatDatePattern(SEPTEMBER, 'dd/MM/yy HH:mm:ss', {
        ...UTC,
        locale: 'en-GB',
      }),
    ).toBe('29/09/26 15:30:05')
  })

  it('tells the month in a date from the month alone', () => {
    const options = {
      ...UTC,
      locale: 'ru-RU',
    }

    expect(formatDatePattern(SEPTEMBER, 'd MMMM', options)).toBe('29 сентября')
    expect(formatDatePattern(SEPTEMBER, 'LLLL', options)).toBe('сентябрь')
  })

  it('prints quoted text as written', () => {
    expect(
      formatDatePattern(SEPTEMBER, "HH'h'mm, 'it''s' d", {
        ...UTC,
        locale: 'pt-BR',
      }),
    ).toBe("15h30, it's 29")
  })

  it('writes the 12-hour clock with the locale day period', () => {
    expect(
      formatDatePattern(SEPTEMBER, 'h:mm a', { ...UTC, locale: 'en-US' }),
    ).toBe('3:30 PM')
    expect(
      formatDatePattern(SEPTEMBER, 'h:mm a', { ...UTC, locale: 'en-GB' }),
    ).toBe('3:30 pm')
  })

  it('reads the wall clock of the zone it is given', () => {
    expect(
      formatDatePattern(SEPTEMBER, 'd MMM HH:mm', {
        locale: 'en-GB',
        timeZone: 'Asia/Tokyo',
      }),
    ).toBe('30 Sept 00:30')
  })

  it('leaves the tokens it does not spell to date-fns', () => {
    expect(formatDatePattern(SEPTEMBER, 'Q', { ...UTC, locale: 'en-GB' })).toBe(
      '3',
    )
  })
})
