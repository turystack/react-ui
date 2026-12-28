import { format as formatWithDateFns } from 'date-fns'

/**
 * A date-fns pattern written with the words of `Intl`.
 *
 * The pattern decides the order and the punctuation; every word in it — a
 * month, a weekday, am/pm — and every digit come from `Intl` in the active
 * locale, the same source the variants use. date-fns on its own writes its
 * English words whatever the locale, so an en-GB app rendered "29 Sep" from a
 * pattern beside "29 Sept" from a variant: two abbreviations of one month on
 * one screen. Through here a pattern and a variant can no longer disagree.
 *
 * Tokens covered: y, M/L (1–5), d, E (1–5), a, H, h, m, s, and quoted literals.
 * Any other token (Q, w, x, ordinals like do…) still goes to date-fns, which has no locale
 * here — it carries numbers or zone offsets, not words.
 */
export type DatePatternOptions = {
  locale: string
  timeZone?: string
}

type DateFields = {
  day: number
  hour: number
  minute: number
  month: number
  second: number
  year: number
}

type WordStyle = 'long' | 'narrow' | 'short'

const dateFormatters = new Map<string, Intl.DateTimeFormat>()

const numberFormatters = new Map<string, Intl.NumberFormat>()

function dateFormatterOf(
  locale: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`
  const cached = dateFormatters.get(key)

  if (cached) {
    return cached
  }

  const formatter = new Intl.DateTimeFormat(locale, options)
  dateFormatters.set(key, formatter)

  return formatter
}

function partOf(
  date: Date,
  locale: string,
  options: Intl.DateTimeFormatOptions,
  type: Intl.DateTimeFormatPartTypes,
): string {
  return (
    dateFormatterOf(locale, options)
      .formatToParts(date)
      .find((part) => part.type === type)?.value ?? ''
  )
}

/** The wall-clock fields of an instant in a zone, as plain numbers. */
function fieldsOf(date: Date, timeZone?: string): DateFields {
  const parts = dateFormatterOf('en-US', {
    day: 'numeric',
    hour: 'numeric',
    hourCycle: 'h23',
    minute: 'numeric',
    month: 'numeric',
    second: 'numeric',
    timeZone,
    year: 'numeric',
  }).formatToParts(date)

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0)

  return {
    day: read('day'),
    hour: read('hour') % 24,
    minute: read('minute'),
    month: read('month'),
    second: read('second'),
    year: read('year'),
  }
}

/** A number in the locale's digits, padded to `digits`, never grouped. */
function digitsOf(value: number, digits: number, locale: string): string {
  const key = `${locale}|${digits}`
  let formatter = numberFormatters.get(key)

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      minimumIntegerDigits: digits,
      useGrouping: false,
    })
    numberFormatters.set(key, formatter)
  }

  return formatter.format(value)
}

function wordStyleOf(length: number): WordStyle {
  if (length === 4) {
    return 'long'
  }

  return length === 5 ? 'narrow' : 'short'
}

function formatToken(
  token: string,
  date: Date,
  fields: DateFields,
  options: DatePatternOptions,
): string {
  const { locale, timeZone } = options
  const letter = token[0]
  const length = token.length

  switch (letter) {
    case 'y':
      return length === 2
        ? digitsOf(fields.year % 100, 2, locale)
        : digitsOf(fields.year, length, locale)
    case 'M':
    case 'L':
      if (length <= 2) {
        return digitsOf(fields.month, length, locale)
      }

      // M is the month inside a date (the genitive in Slavic languages), L
      // the month standing alone — Intl draws the same line.
      return letter === 'M'
        ? partOf(
            date,
            locale,
            { day: 'numeric', month: wordStyleOf(length), timeZone },
            'month',
          )
        : partOf(
            date,
            locale,
            { month: wordStyleOf(length), timeZone },
            'month',
          )
    case 'd':
      return digitsOf(fields.day, length, locale)
    case 'E':
      return partOf(
        date,
        locale,
        { timeZone, weekday: wordStyleOf(length) },
        'weekday',
      )
    case 'a':
      return partOf(
        date,
        locale,
        { hour: 'numeric', hourCycle: 'h12', timeZone },
        'dayPeriod',
      )
    case 'H':
      return digitsOf(fields.hour, length, locale)
    case 'h':
      return digitsOf(fields.hour % 12 || 12, length, locale)
    case 'm':
      return digitsOf(fields.minute, length, locale)
    case 's':
      return digitsOf(fields.second, length, locale)
    default:
      return formatWithDateFns(date, token)
  }
}

function isLetter(character: string): boolean {
  return /[A-Za-z]/.test(character)
}

export function formatDatePattern(
  date: Date,
  pattern: string,
  options: DatePatternOptions,
): string {
  const fields = fieldsOf(date, options.timeZone)
  let output = ''
  let index = 0

  while (index < pattern.length) {
    const character = pattern[index] ?? ''

    if (character === "'") {
      // '' is a quote; anything else between quotes is printed as written.
      if (pattern[index + 1] === "'") {
        output += "'"
        index += 2
        continue
      }

      index += 1

      while (index < pattern.length) {
        if (pattern[index] === "'") {
          if (pattern[index + 1] === "'") {
            output += "'"
            index += 2
            continue
          }

          index += 1
          break
        }

        output += pattern[index]
        index += 1
      }

      continue
    }

    if (isLetter(character)) {
      let end = index

      while (pattern[end] === character) {
        end += 1
      }

      // date-fns reads "do", "Mo"… as one ordinal token ("29th"); it keeps it.
      if (character !== 'o' && pattern[end] === 'o') {
        output += formatWithDateFns(date, pattern.slice(index, end + 1))
        index = end + 1
        continue
      }

      output += formatToken(pattern.slice(index, end), date, fields, options)
      index = end
      continue
    }

    output += character
    index += 1
  }

  return output
}
