/**
 * DateText
 *
 * Renders a date the way the reader's locale writes dates.
 *
 * Behavior:
 * - Accepts a Date, an ISO string or an epoch number; anything unreadable
 *   renders the fallback instead of "Invalid Date"
 * - Variants: date, time, dateTime, relative ("2 hours ago"), timestamp
 *   ("5 minutes ago", then "20 Nov"), calendar ("Today"), month, weekday and
 *   iso
 * - Range mode reads a from/to pair; a half-open range reads back as
 *   "From 24/08/2026" or "Up to 24/08/2026", the same wording the range input
 *   uses
 * - `format` takes a date-fns pattern and wins over the variant. The pattern
 *   orders the parts only: its month and weekday names, am/pm and digits come
 *   from Intl in the active locale, so a pattern and a variant on one screen
 *   spell the same month the same way (en-GB "29 Sept" from both)
 * - The relative variant with `live` re-renders once a minute, so "a minute
 *   ago" does not sit there for an hour
 * - `timestamp` is how a screen shows when something happened or will
 *   happen (any `_at` value). Under a minute "now"; under an hour "5 minutes
 *   ago"; under a day "3 hours ago"; then calendar days in the time zone,
 *   "yesterday" or "3 days ago", while fewer than seven; past that the date
 *   itself, "20 Nov", with the year only when it is not this one. Units round
 *   down; the future mirrors it ("in 3 hours", "tomorrow"). Lower case, as
 *   Intl writes it, so it reads the same in a cell and mid-sentence ("Last
 *   active 5 minutes ago"). It keeps up with the clock once a minute (`live={false}` freezes it). The exact date and time, with the
 *   zone, opens in a tooltip on hover and on focus — the value takes focus
 * - A date that is not an instant — a birthday, a due day — stays `date`:
 *   "in 3 days" would mean a different day in another zone
 *
 * Implementation:
 * - Intl.DateTimeFormat for the calendar shapes, Intl.RelativeTimeFormat for
 *   the relative one — both take the locale as a string, which is what the
 *   FormatProvider carries. A pattern (`format`, or the provider's
 *   dateFormat/timeFormat/dateTimeFormat) goes through `formatDatePattern`,
 *   which fills each token from Intl in that locale and time zone
 * - Renders a <time> element, so the machine-readable instant travels with the
 *   human-readable one
 * - <DateText value={booking.created_at} variant="timestamp" />
 * - <DateText value={booking.createdAt} variant="relative" live />
 * - <DateText mode="range" value={{ from, to }} />
 *
 * Dependencies: FormatProvider, TuryMessagesProvider, FormatterText, date-fns
 */

import type { FormatterTextProps } from '@/components/formatter-text/formatter-text.types'

export type DateTextValue = Date | string | number | null | undefined

export type DateTextVariant =
  | 'date'
  | 'time'
  | 'dateTime'
  | 'relative'
  | 'timestamp'
  | 'calendar'
  | 'month'
  | 'weekday'
  | 'iso'

export type DateTextRangeValue = {
  from?: DateTextValue
  to?: DateTextValue
}

type DateTextBaseProps = FormatterTextProps & {
  format?: string // date-fns pattern; words come from the locale; overrides the variant
  locale?: string // overrides the FormatProvider locale
  timeZone?: string // overrides the FormatProvider time zone
  variant?: DateTextVariant // shape of the rendered date; default date
}

export type DateTextSingleProps = DateTextBaseProps & {
  mode?: 'single'
  value: DateTextValue // the instant to render
  live?: boolean // relative: refreshes once a minute; timestamp: on unless false
}

export type DateTextRangeProps = DateTextBaseProps & {
  mode: 'range'
  value: DateTextRangeValue | null | undefined // both bounds optional
}

export type DateTextProps = DateTextSingleProps | DateTextRangeProps
