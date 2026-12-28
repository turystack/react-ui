import { formatDatePattern } from '@/internal/date-pattern'

import type {
  SchedulerHours,
  SchedulerSlot,
  SchedulerView,
  SchedulerWeekStartsOn,
} from './scheduler.types'

const MINUTE_MILLISECONDS = 60_000
const DAY_MILLISECONDS = 86_400_000
const MINUTES_PER_DAY = 1440
const RANGE_DASH = '–'

export const DEFAULT_HOURS: SchedulerHours = {
  from: 8,
  to: 20,
}

/** An instant as a wall clock in one time zone: its day and minute of day. */
export type SchedulerMoment = {
  day: string // 'YYYY-MM-DD'
  minutes: number // 0–1439
}

/** A stretch of one day, in minutes from its midnight. */
export type SchedulerSpan = {
  endMinutes: number
  startMinutes: number
}

/** The days a slot covers, both included. */
export type SchedulerDays = {
  first: string
  last: string
}

/** A slot as a bar over a row of columns. */
export type SchedulerSegmentSpan = {
  bar: boolean // all day, or over several days: laid above the ones with a time
  continuesAfter?: boolean // goes on past the last column covered
  continuesBefore?: boolean // began before the first column covered
  first: number // first column covered
  last: number // last column covered
  startsAt: number
}

export type SchedulerLane = {
  lane: number // 0-based position inside its group of overlapping slots
  lanes: number // how many lanes that group needs
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>()

function partsFormatter(timeZone?: string): Intl.DateTimeFormat {
  const key = timeZone ?? ''
  const cached = partsFormatters.get(key)

  if (cached) {
    return cached
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    minute: '2-digit',
    month: '2-digit',
    second: '2-digit',
    timeZone,
    year: 'numeric',
  })

  partsFormatters.set(key, formatter)

  return formatter
}

/** The wall-clock fields of an instant in a time zone. */
function wallFields(date: Date, timeZone?: string) {
  const fields: Record<string, number> = {}

  for (const part of partsFormatter(timeZone).formatToParts(date)) {
    if (part.type !== 'literal') {
      fields[part.type] = Number(part.value)
    }
  }

  return {
    day: fields.day ?? 1,
    hour: (fields.hour ?? 0) % 24,
    minute: fields.minute ?? 0,
    month: fields.month ?? 1,
    second: fields.second ?? 0,
    year: fields.year ?? 1970,
  }
}

function pad(value: number, length = 2) {
  return String(value).padStart(length, '0')
}

/** Where an instant falls on the wall clock of `timeZone`. */
export function zonedMoment(date: Date, timeZone?: string): SchedulerMoment {
  const fields = wallFields(date, timeZone)

  return {
    day: `${pad(fields.year, 4)}-${pad(fields.month)}-${pad(fields.day)}`,
    minutes: fields.hour * 60 + fields.minute,
  }
}

/** How far `timeZone` is ahead of UTC at an instant, in milliseconds. */
function offsetAt(instant: number, timeZone?: string): number {
  const whole = Math.floor(instant / 1000) * 1000
  const fields = wallFields(new Date(whole), timeZone)
  const wall = Date.UTC(
    fields.year,
    fields.month - 1,
    fields.day,
    fields.hour,
    fields.minute,
    fields.second,
  )

  return wall - whole
}

/**
 * The instant a wall clock in `timeZone` reads `day` at `minutes`. Two passes,
 * because the offset at the guess may differ from the offset at the answer on
 * a day the clocks change. A time the clocks skip is read as the moment they
 * jump past it, so a day that has no midnight begins at its first instant.
 */
export function zonedInstant(
  day: string,
  minutes: number,
  timeZone?: string,
): Date {
  const wall = Date.parse(`${day}T00:00:00Z`) + minutes * MINUTE_MILLISECONDS
  const first = offsetAt(wall, timeZone)
  const second = offsetAt(wall - first, timeZone)
  const actual = offsetAt(wall - second, timeZone)
  const offset = actual === second ? second : Math.min(first, second, actual)

  return new Date(wall - offset)
}

export function addDays(day: string, amount: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + amount * DAY_MILLISECONDS)
    .toISOString()
    .slice(0, 10)
}

/** 0 is Sunday, like `Date#getDay`. */
export function weekdayOf(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay()
}

/** The same day `amount` months away — or that month's last, when it is shorter. */
export function addMonths(day: string, amount: number): string {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number)
  const lastDate = new Date(Date.UTC(year, month + amount, 0)).getUTCDate()

  return new Date(Date.UTC(year, month - 1 + amount, Math.min(date, lastDate)))
    .toISOString()
    .slice(0, 10)
}

/** The days a view draws around `day`. */
export function visibleDays(
  view: SchedulerView,
  day: string,
  weekStartsOn: SchedulerWeekStartsOn,
): string[] {
  if (view === 'day') {
    return [day]
  }

  const weekStart = (of: string) =>
    addDays(of, -((weekdayOf(of) - weekStartsOn + 7) % 7))
  const monthStart = `${day.slice(0, 8)}01`
  const first = weekStart(view === 'month' ? monthStart : day)
  const last = addDays(
    view === 'month' ? weekStart(addDays(addMonths(monthStart, 1), -1)) : first,
    6,
  )
  const days: string[] = []

  for (let current = first; current <= last; current = addDays(current, 1)) {
    days.push(current)
  }

  return days
}

/** One day, week or month from `date`, keeping its time of day. */
export function shiftDate(
  date: Date,
  view: SchedulerView,
  direction: -1 | 1,
  timeZone?: string,
): Date {
  const moment = zonedMoment(date, timeZone)
  const day =
    view === 'month'
      ? addMonths(moment.day, direction)
      : addDays(moment.day, direction * (view === 'week' ? 7 : 1))

  return zonedInstant(day, moment.minutes, timeZone)
}

/**
 * The days a slot covers. Its end does not count: a slot that ends at
 * midnight does not touch the day that begins there.
 */
export function slotDays(
  slot: Pick<SchedulerSlot, 'endsAt' | 'startsAt'>,
  timeZone?: string,
): SchedulerDays {
  const start = slot.startsAt.getTime()
  const lastMoment = Math.max(start, slot.endsAt.getTime() - 1)

  return {
    first: zonedMoment(slot.startsAt, timeZone).day,
    last: zonedMoment(new Date(lastMoment), timeZone).day,
  }
}

/**
 * A slot `days` and `minutes` away on the wall clock. One with hours keeps
 * its length in real time; an all-day one keeps the days it covers, which are
 * not always 24 hours long.
 */
export function shiftSlot(
  slot: SchedulerSlot,
  shift: { days: number; minutes: number },
  timeZone?: string,
): { endsAt: Date; startsAt: Date } {
  if (slot.allDay) {
    const { first, last } = slotDays(slot, timeZone)

    return {
      endsAt: zonedInstant(addDays(last, shift.days + 1), 0, timeZone),
      startsAt: zonedInstant(addDays(first, shift.days), 0, timeZone),
    }
  }

  const start = slot.startsAt.getTime()
  const moment = zonedMoment(slot.startsAt, timeZone)
  const moved = zonedInstant(
    addDays(moment.day, shift.days),
    moment.minutes + shift.minutes,
    timeZone,
  )
  const startsAt = new Date(moved.getTime() + (start % MINUTE_MILLISECONDS))

  return {
    endsAt: new Date(startsAt.getTime() + slot.endsAt.getTime() - start),
    startsAt,
  }
}

/** What runs over days first, then by day, the longest first, then by time. */
export function compareSegments(
  first: SchedulerSegmentSpan,
  second: SchedulerSegmentSpan,
): number {
  return (
    Number(second.bar) - Number(first.bar) ||
    first.first - second.first ||
    second.last - second.first - (first.last - first.first) ||
    first.startsAt - second.startsAt
  )
}

/**
 * Lanes for bars laid over a row of days. Each takes the first lane free along
 * all of its columns. With `laneLimit`, a bar that has no such lane is drawn
 * in pieces, on the days that still have room, and left out of the others.
 */
export function layoutSegments<TSegment extends SchedulerSegmentSpan>(
  segments: TSegment[],
  laneLimit = Number.POSITIVE_INFINITY,
): (TSegment & { lane: number })[] {
  const taken = new Set<string>()
  const laid: (TSegment & { lane: number })[] = []

  const freeLane = (first: number, last: number) => {
    for (let lane = 0; lane < laneLimit; lane += 1) {
      let column = first

      while (column <= last && !taken.has(`${column}:${lane}`)) {
        column += 1
      }

      if (column > last) {
        return lane
      }
    }

    return -1
  }

  const place = (
    segment: TSegment,
    lane: number,
    first: number,
    last: number,
  ) => {
    for (let column = first; column <= last; column += 1) {
      taken.add(`${column}:${lane}`)
    }

    laid.push({
      ...segment,
      continuesAfter: segment.continuesAfter || last < segment.last,
      continuesBefore: segment.continuesBefore || first > segment.first,
      first,
      lane,
      last,
    })
  }

  for (const segment of [...segments].sort(compareSegments)) {
    const whole = freeLane(segment.first, segment.last)

    if (whole !== -1) {
      place(segment, whole, segment.first, segment.last)
      continue
    }

    let column = segment.first

    while (column <= segment.last) {
      const lane = freeLane(column, column)
      let last = column

      while (
        lane !== -1 &&
        last < segment.last &&
        !taken.has(`${last + 1}:${lane}`)
      ) {
        last += 1
      }

      if (lane !== -1) {
        place(segment, lane, column, last)
      }

      column = last + 1
    }
  }

  return laid
}

/** Hours made whole and ordered: 0 ≤ from < to ≤ 24. */
export function normalizeHours(hours: SchedulerHours): SchedulerHours {
  const from = Math.min(23, Math.max(0, Math.floor(hours.from)))
  const to = Math.min(24, Math.max(from + 1, Math.ceil(hours.to)))

  return {
    from,
    to,
  }
}

/**
 * The part of a slot that falls on `day`, in that day's minutes — or null
 * when it does not touch it. A slot crossing midnight gets a span in each day.
 */
export function spanOnDay(
  startsAt: Date,
  endsAt: Date,
  day: string,
  timeZone?: string,
): SchedulerSpan | null {
  const start = zonedMoment(startsAt, timeZone)
  const end = zonedMoment(endsAt, timeZone)

  if (start.day > day || end.day < day) {
    return null
  }

  const startMinutes = start.day < day ? 0 : start.minutes
  const endMinutes = end.day > day ? MINUTES_PER_DAY : end.minutes

  return endMinutes > startMinutes
    ? {
        endMinutes,
        startMinutes,
      }
    : null
}

/** A span cut to the drawn hours, or null when nothing of it is drawn. */
export function clipToHours(
  span: SchedulerSpan,
  hours: SchedulerHours,
): SchedulerSpan | null {
  const startMinutes = Math.max(span.startMinutes, hours.from * 60)
  const endMinutes = Math.min(span.endMinutes, hours.to * 60)

  return endMinutes > startMinutes
    ? {
        endMinutes,
        startMinutes,
      }
    : null
}

/** Top and height of a span, as percentages of the drawn hours. */
export function placeSpan(span: SchedulerSpan, hours: SchedulerHours) {
  const total = (hours.to - hours.from) * 60

  return {
    height: ((span.endMinutes - span.startMinutes) / total) * 100,
    top: ((span.startMinutes - hours.from * 60) / total) * 100,
  }
}

/** Where a minute of the day sits, as a percentage of the drawn hours — null outside them. */
export function placeMinute(
  minutes: number,
  hours: SchedulerHours,
): number | null {
  if (minutes < hours.from * 60 || minutes > hours.to * 60) {
    return null
  }

  return ((minutes - hours.from * 60) / ((hours.to - hours.from) * 60)) * 100
}

/**
 * Lanes for slots that overlap: sorted by start (longest first on a tie),
 * each slot takes the first lane free at its start, and every slot of a
 * group of transitively overlapping slots shares that group's lane count.
 * Slots that only touch (one ends as the next starts) do not overlap.
 */
export function layoutLanes(
  spans: (SchedulerSpan & {
    id: string
  })[],
): Map<string, SchedulerLane> {
  const sorted = [...spans].sort(
    (first, second) =>
      first.startMinutes - second.startMinutes ||
      second.endMinutes - first.endMinutes,
  )
  const result = new Map<string, SchedulerLane>()
  let group: {
    id: string
    lane: number
  }[] = []
  let laneEnds: number[] = []
  let groupEnd = Number.NEGATIVE_INFINITY

  const closeGroup = () => {
    for (const member of group) {
      result.set(member.id, {
        lane: member.lane,
        lanes: laneEnds.length,
      })
    }

    group = []
    laneEnds = []
  }

  for (const span of sorted) {
    if (span.startMinutes >= groupEnd) {
      closeGroup()
    }

    let lane = laneEnds.findIndex((end) => end <= span.startMinutes)

    if (lane === -1) {
      lane = laneEnds.length
      laneEnds.push(span.endMinutes)
    } else {
      laneEnds[lane] = span.endMinutes
    }

    group.push({
      id: span.id,
      lane,
    })
    groupEnd = Math.max(groupEnd, span.endMinutes)
  }

  closeGroup()

  return result
}

/** How many picking cells the drawn hours hold. */
export function cellCount(hours: SchedulerHours, snapMinutes: number): number {
  return Math.floor(((hours.to - hours.from) * 60) / snapMinutes)
}

/** The minute of day a cell starts at. */
export function cellMinutes(
  row: number,
  hours: SchedulerHours,
  snapMinutes: number,
): number {
  return hours.from * 60 + row * snapMinutes
}

/** The span between two cells of a column, both included, in either order. */
export function cellRange(
  firstRow: number,
  secondRow: number,
  hours: SchedulerHours,
  snapMinutes: number,
): SchedulerSpan {
  const low = Math.min(firstRow, secondRow)
  const high = Math.max(firstRow, secondRow)

  return {
    endMinutes: cellMinutes(high + 1, hours, snapMinutes),
    startMinutes: cellMinutes(low, hours, snapMinutes),
  }
}

/** Seats taken out of seats in total — and whether none are left. */
export function occupancy(booked: number | undefined, capacity?: number) {
  if (capacity === undefined) {
    return null
  }

  const taken = Math.max(0, booked ?? 0)

  return {
    booked: taken,
    capacity,
    full: taken >= capacity,
  }
}

/**
 * A minute of day as the locale writes a time. A wall time, so it is
 * formatted in UTC from a UTC date: no zone can shift it. `timeFormat` is the
 * FormatProvider's date-fns pattern, when the app set one; its am/pm and
 * digits are the locale's, as in DateText.
 */
export function formatMinutes(
  minutes: number,
  locale: string,
  timeFormat?: string,
): string {
  if (timeFormat) {
    return formatDatePattern(
      new Date(Date.UTC(2000, 0, 1, 0, minutes)),
      timeFormat,
      { locale, timeZone: 'UTC' },
    )
  }

  return new Intl.DateTimeFormat(locale, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(2000, 0, 1, 0, minutes)))
}

export function formatSpan(
  span: SchedulerSpan,
  locale: string,
  timeFormat?: string,
): string {
  return `${formatMinutes(span.startMinutes, locale, timeFormat)}${RANGE_DASH}${formatMinutes(span.endMinutes, locale, timeFormat)}`
}

function dayInstant(day: string) {
  return new Date(`${day}T12:00:00Z`)
}

/** A calendar day in words, with `Intl` options — the day is not shifted by any zone. */
export function formatDay(
  day: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(locale, {
    ...options,
    timeZone: 'UTC',
  }).format(dayInstant(day))
}

/** The title of the toolbar: one day in full, or the week as a range. */
export function formatRangeTitle(days: string[], locale: string): string {
  const first = days[0] ?? ''
  const last = days.at(-1) ?? first

  if (first === last) {
    return formatDay(first, locale, {
      day: 'numeric',
      month: 'long',
      weekday: 'long',
      year: 'numeric',
    })
  }

  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).formatRange(dayInstant(first), dayInstant(last))
}

/** The title of the toolbar in the month view. */
export function formatMonthTitle(day: string, locale: string): string {
  return formatDay(day, locale, {
    month: 'long',
    year: 'numeric',
  })
}

/** Days in words: "Monday, November 23", or the two ends of a range. */
export function formatDays(days: SchedulerDays, locale: string): string {
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'long',
  }

  return days.first === days.last
    ? formatDay(days.first, locale, {
        ...options,
        weekday: 'long',
      })
    : new Intl.DateTimeFormat(locale, {
        ...options,
        timeZone: 'UTC',
      }).formatRange(dayInstant(days.first), dayInstant(days.last))
}
