import { useInterval } from '@turystack/react-hooks'
import { useState } from 'react'

import { useFormat } from '@/components/format-provider'
import type { FormatValues } from '@/components/format-provider/format-provider.types'
import {
  DEFAULT_FALLBACK,
  FormatterText,
  RANGE_SEPARATOR,
} from '@/components/formatter-text/formatter-text'
import type { TuryMessages } from '@/components/tury-messages-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { formatDatePattern } from '@/internal/date-pattern'

import type {
  DateTextProps,
  DateTextRangeProps,
  DateTextSingleProps,
  DateTextValue,
  DateTextVariant,
} from './date-text.types'
import {
  dayOffset,
  isoDay,
  relativeParts,
  timestampReading,
  toDate,
} from './date-text.utils'

const LIVE_INTERVAL_MILLISECONDS = 60_000

type Resolution = {
  format?: string
  labels: TuryMessages
  locale: string
  timeZone?: string
  values: FormatValues
  variant: DateTextVariant
}

function calendarLabel(date: Date, resolution: Resolution): string | undefined {
  const offset = dayOffset(date, new Date(), resolution.timeZone)

  if (offset === 0) {
    return resolution.labels.dateText.today
  }

  if (offset === -1) {
    return resolution.labels.dateText.yesterday
  }

  if (offset === 1) {
    return resolution.labels.dateText.tomorrow
  }

  return undefined
}

function formatTimestamp(date: Date, resolution: Resolution): string {
  const { locale, timeZone } = resolution
  const reading = timestampReading(date, new Date(), timeZone)

  if (reading.kind === 'relative') {
    return new Intl.RelativeTimeFormat(locale, {
      numeric: 'auto',
    }).format(reading.amount, reading.unit)
  }

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone,
    ...(reading.withYear
      ? {
          year: 'numeric',
        }
      : {}),
  }).format(date)
}

/** The exact instant behind a timestamp, in the reader's locale and zone. */
function formatExactInstant(date: Date, resolution: Resolution): string {
  return new Intl.DateTimeFormat(resolution.locale, {
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    month: 'long',
    timeZone: resolution.timeZone,
    timeZoneName: 'short',
    weekday: 'long',
    year: 'numeric',
  }).format(date)
}

function formatDate(date: Date, resolution: Resolution): string {
  const { format, locale, timeZone, values, variant } = resolution
  // A pattern only orders the parts; the words and digits are Intl's, in the
  // same locale as every variant, so one screen never spells a month twice.
  const formatPattern = (pattern: string) =>
    formatDatePattern(date, pattern, { locale, timeZone })

  if (format) {
    return formatPattern(format)
  }

  if (variant === 'timestamp') {
    return formatTimestamp(date, resolution)
  }

  if (variant === 'relative') {
    const { amount, unit } = relativeParts(date.getTime() - Date.now())

    return new Intl.RelativeTimeFormat(locale, {
      numeric: 'auto',
    }).format(amount, unit)
  }

  if (variant === 'calendar') {
    const label = calendarLabel(date, resolution)

    if (label) {
      return label
    }
  }

  if (variant === 'iso') {
    return isoDay(date, timeZone)
  }

  if (variant === 'month') {
    return new Intl.DateTimeFormat(locale, {
      month: 'long',
      timeZone,
      year: 'numeric',
    }).format(date)
  }

  if (variant === 'weekday') {
    return new Intl.DateTimeFormat(locale, {
      timeZone,
      weekday: 'long',
    }).format(date)
  }

  if (variant === 'time') {
    return values.timeFormat
      ? formatPattern(values.timeFormat)
      : new Intl.DateTimeFormat(locale, {
          hour: '2-digit',
          minute: '2-digit',
          timeZone,
        }).format(date)
  }

  if (variant === 'dateTime') {
    return values.dateTimeFormat
      ? formatPattern(values.dateTimeFormat)
      : new Intl.DateTimeFormat(locale, {
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          month: '2-digit',
          timeZone,
          year: 'numeric',
        }).format(date)
  }

  return values.dateFormat
    ? formatPattern(values.dateFormat)
    : new Intl.DateTimeFormat(locale, {
        day: '2-digit',
        month: '2-digit',
        timeZone,
        year: 'numeric',
      }).format(date)
}

function useResolution(properties: DateTextProps): Resolution {
  const values = useFormat()
  const labels = useTuryMessages()

  return {
    format: properties.format,
    labels,
    locale: properties.locale ?? values.locale,
    timeZone: properties.timeZone ?? values.timeZone,
    values,
    variant: properties.variant ?? 'date',
  }
}

function useLiveTick(enabled: boolean) {
  const [, setTick] = useState(0)

  useInterval(
    () => setTick((current) => current + 1),
    enabled ? LIVE_INTERVAL_MILLISECONDS : null,
  )
}

function readBound(
  value: DateTextValue,
  resolution: Resolution,
): string | undefined {
  const date = toDate(value)

  return date ? formatDate(date, resolution) : undefined
}

function DateTextSingle(properties: DateTextSingleProps) {
  const resolution = useResolution(properties)
  const date = toDate(properties.value)

  let ticksLive = false

  if (resolution.variant === 'relative') {
    ticksLive = Boolean(properties.live)
  }

  // A timestamp is read against the clock, so it keeps up with it unless the
  // caller freezes it.
  if (resolution.variant === 'timestamp') {
    ticksLive = properties.live !== false
  }

  useLiveTick(ticksLive)

  const fallback = properties.fallback ?? DEFAULT_FALLBACK

  return (
    <FormatterText
      {...properties}
      dateTime={date?.toISOString()}
      hint={
        date && resolution.variant === 'timestamp' && !properties.format
          ? formatExactInstant(date, resolution)
          : undefined
      }
      published={{
        'data-variant': resolution.variant,
      }}
      tag="time"
      testId="date-text"
      text={date ? formatDate(date, resolution) : fallback}
    />
  )
}

function DateTextRange(properties: DateTextRangeProps) {
  const resolution = useResolution(properties)
  const labels = useTuryMessages()
  const from = readBound(properties.value?.from, resolution)
  const to = readBound(properties.value?.to, resolution)
  const fallback = properties.fallback ?? DEFAULT_FALLBACK

  const text = from
    ? to
      ? `${from}${RANGE_SEPARATOR}${to}`
      : labels.common.from(from)
    : to
      ? labels.common.upTo(to)
      : fallback

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': resolution.variant,
      }}
      testId="date-text"
      text={text}
    />
  )
}

export function DateText(properties: DateTextProps) {
  if (properties.mode === 'range') {
    return <DateTextRange {...properties} />
  }

  return <DateTextSingle {...properties} />
}
