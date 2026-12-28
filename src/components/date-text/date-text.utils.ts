import type { DateTextValue } from './date-text.types'

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const MONTH = 30 * DAY
const YEAR = 365 * DAY

/**
 * A date-only string ('2026-08-24') is parsed by the platform as UTC midnight,
 * so it can render as the day before in a western time zone. That is the
 * platform's rule, not something to paper over here — an app that means a
 * local day should say so with a time.
 */
export function toDate(value: DateTextValue): Date | null {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const date = value instanceof Date ? value : new Date(value)

  const invalid = Number.isNaN(date.getTime())

  return invalid ? null : date
}

/** The calendar day an instant falls on, as seen from a time zone. */
export function isoDay(date: Date, timeZone?: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone,
    year: 'numeric',
  }).format(date)
}

/** Whole calendar days between two instants, counted in `timeZone`. */
export function dayOffset(
  value: Date,
  reference: Date,
  timeZone?: string,
): number {
  const from = Date.parse(`${isoDay(reference, timeZone)}T00:00:00Z`)
  const to = Date.parse(`${isoDay(value, timeZone)}T00:00:00Z`)

  return Math.round((to - from) / DAY)
}

/**
 * The coarsest unit that still says something true. Thresholds follow the ones
 * date-fns settled on: 45 seconds is still "now", 22 hours is still "hours".
 */
export function relativeParts(differenceMilliseconds: number): {
  amount: number
  unit: Intl.RelativeTimeFormatUnit
} {
  const absolute = Math.abs(differenceMilliseconds)

  if (absolute < 45 * SECOND) {
    return {
      amount: Math.round(differenceMilliseconds / SECOND),
      unit: 'second',
    }
  }

  if (absolute < 45 * MINUTE) {
    return {
      amount: Math.round(differenceMilliseconds / MINUTE),
      unit: 'minute',
    }
  }

  if (absolute < 22 * HOUR) {
    return {
      amount: Math.round(differenceMilliseconds / HOUR),
      unit: 'hour',
    }
  }

  if (absolute < 26 * DAY) {
    return {
      amount: Math.round(differenceMilliseconds / DAY),
      unit: 'day',
    }
  }

  if (absolute < 11 * MONTH) {
    return {
      amount: Math.round(differenceMilliseconds / MONTH),
      unit: 'month',
    }
  }

  return {
    amount: Math.round(differenceMilliseconds / YEAR),
    unit: 'year',
  }
}

/** How far back or ahead a timestamp still reads as relative, in calendar days. */
export const TIMESTAMP_RELATIVE_DAYS = 7

export type TimestampReading =
  | {
      kind: 'relative'
      amount: number
      unit: Intl.RelativeTimeFormatUnit
    }
  | {
      kind: 'absolute'
      withYear: boolean
    }

/**
 * The timestamp rule (GitHub, Linear and Slack read the same way): under a
 * minute is "now"; under an hour, whole minutes; under a day, whole hours;
 * then calendar days in `timeZone` — "yesterday", "3 days ago" — while fewer
 * than seven; past that, the date itself, with the year only when it is not
 * this one. Whole units round down, so "5 minutes ago" never means 4m31s. The
 * future mirrors it: "in 3 hours", "tomorrow", "in 3 days".
 */
export function timestampReading(
  date: Date,
  now: Date,
  timeZone?: string,
): TimestampReading {
  const difference = date.getTime() - now.getTime()
  const absolute = Math.abs(difference)
  const sign = difference < 0 ? -1 : 1

  if (absolute < MINUTE) {
    return {
      amount: 0,
      kind: 'relative',
      unit: 'second',
    }
  }

  if (absolute < HOUR) {
    return {
      amount: sign * Math.floor(absolute / MINUTE),
      kind: 'relative',
      unit: 'minute',
    }
  }

  const days = dayOffset(date, now, timeZone)

  if (absolute < DAY || days === 0) {
    return {
      amount: sign * Math.floor(absolute / HOUR),
      kind: 'relative',
      unit: 'hour',
    }
  }

  if (Math.abs(days) < TIMESTAMP_RELATIVE_DAYS) {
    return {
      amount: days,
      kind: 'relative',
      unit: 'day',
    }
  }

  return {
    kind: 'absolute',
    withYear:
      isoDay(date, timeZone).slice(0, 4) !== isoDay(now, timeZone).slice(0, 4),
  }
}
