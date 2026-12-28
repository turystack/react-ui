/**
 * Pure helpers for parsing, formatting and clamping time strings used by
 * TimeInput. Adapted from Mantine's TimePicker utils.
 *
 * Strings are `HH:MM` or `HH:MM:SS`, 24-hour, zero-padded. `null` represents
 * "no value". Partial entries (a single segment filled) never produce a
 * formatted string — formatTime returns `null` until all required segments
 * are present.
 */

export type TimeParts = {
  hours: number | null
  minutes: number | null
  seconds: number | null
}

const EMPTY: TimeParts = {
  hours: null,
  minutes: null,
  seconds: null,
}

function pad(unit: number): string {
  return String(unit).padStart(2, '0')
}

export function parseTime(
  value: string | null | undefined,
  withSeconds: boolean,
): TimeParts {
  if (!value) {
    return EMPTY
  }
  const timePattern = withSeconds
    ? /^(\d{1,2}):(\d{1,2}):(\d{1,2})$/
    : /^(\d{1,2}):(\d{1,2})$/
  const match = timePattern.exec(value.trim())
  if (!match) {
    return EMPTY
  }
  const hours = Number(match[1])
  const minutes = Number(match[2])
  const seconds = withSeconds ? Number(match[3]) : 0
  if (hours > 23 || minutes > 59 || seconds > 59) {
    return EMPTY
  }
  return {
    hours,
    minutes,
    seconds: withSeconds ? seconds : 0,
  }
}

export function formatTime(
  parts: TimeParts,
  withSeconds: boolean,
): string | null {
  if (parts.hours === null || parts.minutes === null) {
    return null
  }
  if (withSeconds && parts.seconds === null) {
    return null
  }
  return withSeconds
    ? `${pad(parts.hours)}:${pad(parts.minutes)}:${pad(parts.seconds ?? 0)}`
    : `${pad(parts.hours)}:${pad(parts.minutes)}`
}

export function clampTime(
  value: string,
  withSeconds: boolean,
  minTime?: string,
  maxTime?: string,
): string {
  const parts = parseTime(value, withSeconds)
  if (parts.hours === null || parts.minutes === null) {
    return value
  }
  let total = parts.hours * 3600 + parts.minutes * 60 + (parts.seconds ?? 0)
  if (minTime) {
    const min = parseTime(minTime, withSeconds)
    if (min.hours !== null && min.minutes !== null) {
      const minTotal = min.hours * 3600 + min.minutes * 60 + (min.seconds ?? 0)
      if (total < minTotal) {
        total = minTotal
      }
    }
  }
  if (maxTime) {
    const max = parseTime(maxTime, withSeconds)
    if (max.hours !== null && max.minutes !== null) {
      const maxTotal = max.hours * 3600 + max.minutes * 60 + (max.seconds ?? 0)
      if (total > maxTotal) {
        total = maxTotal
      }
    }
  }
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return (
    formatTime(
      {
        hours,
        minutes,
        seconds,
      },
      withSeconds,
    ) ?? value
  )
}

/**
 * Best-effort parse of a pasted payload. Accepts `H:M`, `HH:MM`, `H:M:S`,
 * `HH:MM:SS`. Out-of-range parts are clamped to segment max.
 */
export function parsePaste(
  payload: string,
  withSeconds: boolean,
): TimeParts | null {
  const timePattern = withSeconds
    ? /^(\d{1,2}):(\d{1,2}):(\d{1,2})$/
    : /^(\d{1,2}):(\d{1,2})$/
  const match = timePattern.exec(payload.trim())
  if (!match) {
    return null
  }
  return {
    hours: Math.min(23, Number(match[1])),
    minutes: Math.min(59, Number(match[2])),
    seconds: withSeconds ? Math.min(59, Number(match[3])) : 0,
  }
}
