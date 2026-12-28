import { describe, expect, it } from 'vitest'

import {
  addDays,
  addMonths,
  cellCount,
  cellRange,
  clipToHours,
  formatMinutes,
  formatRangeTitle,
  layoutLanes,
  layoutSegments,
  normalizeHours,
  occupancy,
  placeMinute,
  placeSpan,
  shiftDate,
  shiftSlot,
  slotDays,
  spanOnDay,
  visibleDays,
  weekdayOf,
  zonedInstant,
  zonedMoment,
} from './scheduler.utils'

const HOURS = {
  from: 8,
  to: 20,
}

describe('zoned days and minutes', () => {
  it('reads the wall clock of the zone it is given', () => {
    const instant = new Date('2026-11-24T01:30:00Z')

    expect(zonedMoment(instant, 'UTC')).toEqual({
      day: '2026-11-24',
      minutes: 90,
    })
    expect(zonedMoment(instant, 'America/Sao_Paulo')).toEqual({
      day: '2026-11-23',
      minutes: 22 * 60 + 30,
    })
  })

  it('turns a wall clock back into the instant, across offsets', () => {
    expect(zonedInstant('2026-07-01', 600, 'America/New_York')).toEqual(
      new Date('2026-07-01T14:00:00Z'),
    )
    expect(zonedInstant('2026-01-15', 600, 'America/New_York')).toEqual(
      new Date('2026-01-15T15:00:00Z'),
    )
    expect(zonedInstant('2026-11-24', 1440, 'UTC')).toEqual(
      new Date('2026-11-25T00:00:00Z'),
    )
  })

  it('round-trips through a zone', () => {
    const instant = new Date('2026-03-10T17:45:00Z')
    const moment = zonedMoment(instant, 'Europe/Lisbon')

    expect(zonedInstant(moment.day, moment.minutes, 'Europe/Lisbon')).toEqual(
      instant,
    )
  })
})

describe('the days a view draws', () => {
  it('counts days and weekdays on the calendar', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(weekdayOf('2026-11-24')).toBe(2)
  })

  it('draws the week holding the day, from weekStartsOn', () => {
    expect(visibleDays('week', '2026-11-24', 0)).toEqual([
      '2026-11-22',
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
    ])
    expect(visibleDays('week', '2026-11-22', 1)[0]).toBe('2026-11-16')
    expect(visibleDays('week', '2026-11-23', 1)[0]).toBe('2026-11-23')
  })

  it('draws the day alone in the day view', () => {
    expect(visibleDays('day', '2026-11-24', 0)).toEqual(['2026-11-24'])
  })

  it('moves a week or a day, keeping the time of day', () => {
    const date = new Date('2026-11-24T13:10:00Z')

    expect(shiftDate(date, 'week', 1, 'UTC')).toEqual(
      new Date('2026-12-01T13:10:00Z'),
    )
    expect(shiftDate(date, 'day', -1, 'UTC')).toEqual(
      new Date('2026-11-23T13:10:00Z'),
    )
  })
})

describe('where a slot is drawn', () => {
  it('keeps the part of a slot on each day it touches', () => {
    const startsAt = new Date('2026-11-24T22:00:00Z')
    const endsAt = new Date('2026-11-25T02:00:00Z')

    expect(spanOnDay(startsAt, endsAt, '2026-11-24', 'UTC')).toEqual({
      endMinutes: 1440,
      startMinutes: 1320,
    })
    expect(spanOnDay(startsAt, endsAt, '2026-11-25', 'UTC')).toEqual({
      endMinutes: 120,
      startMinutes: 0,
    })
    expect(spanOnDay(startsAt, endsAt, '2026-11-26', 'UTC')).toBeNull()
  })

  it('cuts a span to the drawn hours, and drops one outside them', () => {
    expect(
      clipToHours(
        {
          endMinutes: 9 * 60,
          startMinutes: 7 * 60,
        },
        HOURS,
      ),
    ).toEqual({
      endMinutes: 9 * 60,
      startMinutes: 8 * 60,
    })
    expect(
      clipToHours(
        {
          endMinutes: 22 * 60,
          startMinutes: 21 * 60,
        },
        HOURS,
      ),
    ).toBeNull()
  })

  it('places a span as percentages of the drawn hours', () => {
    expect(
      placeSpan(
        {
          endMinutes: 14 * 60,
          startMinutes: 11 * 60,
        },
        HOURS,
      ),
    ).toEqual({
      height: 25,
      top: 25,
    })
    expect(placeMinute(14 * 60, HOURS)).toBe(50)
    expect(placeMinute(21 * 60, HOURS)).toBeNull()
  })

  it('makes hours whole and ordered', () => {
    expect(
      normalizeHours({
        from: 7.5,
        to: 30,
      }),
    ).toEqual({
      from: 7,
      to: 24,
    })
    expect(
      normalizeHours({
        from: 10,
        to: 9,
      }),
    ).toEqual({
      from: 10,
      to: 11,
    })
  })
})

describe('overlapping slots', () => {
  it('gives a slot that overlaps nothing the full width', () => {
    const lanes = layoutLanes([
      {
        endMinutes: 600,
        id: 'a',
        startMinutes: 540,
      },
      {
        endMinutes: 660,
        id: 'b',
        startMinutes: 600,
      },
    ])

    expect(lanes.get('a')).toEqual({
      lane: 0,
      lanes: 1,
    })
    expect(lanes.get('b')).toEqual({
      lane: 0,
      lanes: 1,
    })
  })

  it('puts overlapping slots side by side', () => {
    const lanes = layoutLanes([
      {
        endMinutes: 660,
        id: 'a',
        startMinutes: 540,
      },
      {
        endMinutes: 630,
        id: 'b',
        startMinutes: 570,
      },
      {
        endMinutes: 690,
        id: 'c',
        startMinutes: 630,
      },
    ])

    expect(lanes.get('a')).toEqual({
      lane: 0,
      lanes: 2,
    })
    expect(lanes.get('b')).toEqual({
      lane: 1,
      lanes: 2,
    })
    // c starts as b ends, so it takes b's lane rather than a third one.
    expect(lanes.get('c')).toEqual({
      lane: 1,
      lanes: 2,
    })
  })

  it('counts lanes per group of overlapping slots', () => {
    const lanes = layoutLanes([
      {
        endMinutes: 600,
        id: 'a',
        startMinutes: 540,
      },
      {
        endMinutes: 600,
        id: 'b',
        startMinutes: 540,
      },
      {
        endMinutes: 600,
        id: 'c',
        startMinutes: 540,
      },
      {
        endMinutes: 720,
        id: 'd',
        startMinutes: 660,
      },
    ])

    expect(lanes.get('c')?.lanes).toBe(3)
    expect(lanes.get('d')).toEqual({
      lane: 0,
      lanes: 1,
    })
  })
})

describe('picking cells', () => {
  it('counts cells by the snap', () => {
    expect(cellCount(HOURS, 30)).toBe(24)
    expect(cellCount(HOURS, 15)).toBe(48)
  })

  it('spans two cells in either order, both included', () => {
    expect(cellRange(13, 12, HOURS, 30)).toEqual({
      endMinutes: 15 * 60,
      startMinutes: 14 * 60,
    })
    expect(cellRange(4, 4, HOURS, 15)).toEqual({
      endMinutes: 9 * 60 + 15,
      startMinutes: 9 * 60,
    })
  })
})

describe('capacity', () => {
  it('reads seats taken and whether none are left', () => {
    expect(occupancy(3, 8)).toEqual({
      booked: 3,
      capacity: 8,
      full: false,
    })
    expect(occupancy(8, 8)?.full).toBe(true)
    expect(occupancy(undefined, 4)).toEqual({
      booked: 0,
      capacity: 4,
      full: false,
    })
    expect(occupancy(2)).toBeNull()
  })
})

describe('words', () => {
  it('writes a wall time in the locale, or in the pattern given', () => {
    expect(formatMinutes(14 * 60, 'pt-BR')).toBe('14:00')
    expect(formatMinutes(14 * 60 + 30, 'en-US', 'HH:mm')).toBe('14:30')
  })

  it('spells a pattern day period in the locale, as DateText does', () => {
    expect(formatMinutes(14 * 60 + 30, 'en-GB', 'h:mm a')).toBe('2:30 pm')
    expect(formatMinutes(14 * 60 + 30, 'en-US', 'h:mm a')).toBe('2:30 PM')
  })

  it('titles a week as a range and a day in full', () => {
    const week = formatRangeTitle(visibleDays('week', '2026-11-24', 0), 'en-US')

    expect(week).toMatch(/Nov\s22\s.\s28,\s2026/)
    expect(formatRangeTitle(['2026-11-24'], 'en-US')).toBe(
      'Tuesday, November 24, 2026',
    )
  })
})

describe('month and days', () => {
  const at = (iso: string) => new Date(iso)
  const slot = (startsAt: string, endsAt: string, allDay = false) => ({
    allDay,
    endsAt: at(endsAt),
    id: 'slot',
    startsAt: at(startsAt),
    title: 'Slot',
  })

  it('a month step lands on the last day of a shorter month', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29')
    expect(addMonths('2026-01-15', -1)).toBe('2025-12-15')
    expect(addMonths('2026-12-31', 2)).toBe('2027-02-28')
  })

  it('the month draws the whole weeks that hold it', () => {
    const november = visibleDays('month', '2026-11-24', 0)

    expect(november).toHaveLength(35)
    expect([november[0], november.at(-1)]).toEqual(['2026-11-01', '2026-12-05'])

    const fromMonday = visibleDays('month', '2026-11-24', 1)

    expect(fromMonday).toHaveLength(42)
    expect([fromMonday[0], fromMonday.at(-1)]).toEqual([
      '2026-10-26',
      '2026-12-06',
    ])
    expect(visibleDays('month', '2026-02-10', 0)).toHaveLength(28)
  })

  it('the end of a slot does not count as a day it covers', () => {
    expect(
      slotDays(slot('2026-11-24T00:00:00Z', '2026-11-25T00:00:00Z'), 'UTC'),
    ).toEqual({
      first: '2026-11-24',
      last: '2026-11-24',
    })
    expect(
      slotDays(slot('2026-11-24T22:00:00Z', '2026-11-25T01:00:00Z'), 'UTC'),
    ).toEqual({
      first: '2026-11-24',
      last: '2026-11-25',
    })
    expect(
      slotDays(slot('2026-11-24T10:00:00Z', '2026-11-24T10:00:00Z'), 'UTC'),
    ).toEqual({
      first: '2026-11-24',
      last: '2026-11-24',
    })
  })

  it('a move keeps the wall clock and the length across a clock change', () => {
    // New York falls back on November 1st, 2026.
    const moved = shiftSlot(
      slot('2026-10-31T14:00:00Z', '2026-10-31T15:30:00Z'),
      {
        days: 1,
        minutes: 0,
      },
      'America/New_York',
    )

    expect(moved.startsAt.toISOString()).toBe('2026-11-01T15:00:00.000Z')
    expect(moved.endsAt.toISOString()).toBe('2026-11-01T16:30:00.000Z')
  })

  it('an all-day slot keeps its days, however long they are', () => {
    const moved = shiftSlot(
      slot('2026-10-31T04:00:00Z', '2026-11-01T04:00:00Z', true),
      {
        days: 1,
        minutes: 0,
      },
      'America/New_York',
    )

    expect(moved.startsAt.toISOString()).toBe('2026-11-01T04:00:00.000Z')
    expect(moved.endsAt.toISOString()).toBe('2026-11-02T05:00:00.000Z')
  })

  it('begins a day that has no midnight at its first instant', () => {
    expect(
      zonedInstant('2026-09-06', 0, 'America/Santiago').toISOString(),
    ).toBe('2026-09-06T04:00:00.000Z')

    const days = (startsAt: string, endsAt: string, timeZone: string) => {
      const moved = shiftSlot(
        slot(startsAt, endsAt, true),
        {
          days: 1,
          minutes: 0,
        },
        timeZone,
      )

      return slotDays(moved, timeZone)
    }

    expect(
      days('2026-09-05T04:00:00Z', '2026-09-06T04:00:00Z', 'America/Santiago'),
    ).toEqual({
      first: '2026-09-06',
      last: '2026-09-06',
    })
    expect(
      days('2026-04-22T22:00:00Z', '2026-04-23T22:00:00Z', 'Africa/Cairo'),
    ).toEqual({
      first: '2026-04-24',
      last: '2026-04-24',
    })
  })

  it('draws a bar without a free lane on the days that have room', () => {
    const bar = (id: string, first: number, last: number) => ({
      bar: true,
      first,
      id,
      last,
      startsAt: first,
    })

    expect(
      layoutSegments([bar('a', 1, 2), bar('b', 1, 2), bar('c', 2, 4)], 2).map(
        ({ first, id, lane, last }) => [id, lane, first, last],
      ),
    ).toEqual([
      ['a', 0, 1, 2],
      ['b', 1, 1, 2],
      ['c', 0, 3, 4],
    ])
  })

  it('bars come first and no lane is used twice in a column', () => {
    const laid = layoutSegments([
      {
        bar: false,
        first: 1,
        id: 'late',
        last: 1,
        startsAt: 20,
      },
      {
        bar: false,
        first: 1,
        id: 'early',
        last: 1,
        startsAt: 10,
      },
      {
        bar: true,
        first: 0,
        id: 'bar',
        last: 2,
        startsAt: 30,
      },
      {
        bar: false,
        first: 3,
        id: 'free',
        last: 3,
        startsAt: 5,
      },
    ])

    expect(laid.map(({ id, lane }) => [id, lane])).toEqual([
      ['bar', 0],
      ['early', 1],
      ['late', 2],
      ['free', 0],
    ])
  })
})
