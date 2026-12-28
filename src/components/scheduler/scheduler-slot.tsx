import { Button as ButtonPrimitive } from '@base-ui/react/button'
import type { ReactNode } from 'react'
import type { TuryMessages } from '@/components/tury-messages-provider/tury-messages-provider.types'

import { styles } from './scheduler.shared'
import type { SchedulerSlot, SchedulerSlotTone } from './scheduler.types'
import {
  formatDay,
  formatMinutes,
  formatSpan,
  occupancy,
  type SchedulerDays,
  slotDays,
  zonedMoment,
} from './scheduler.utils'
import type { SchedulerCell, SchedulerMover } from './use-slot-move'

/** The words, zone and formats every slot is described with. */
export type SchedulerFormat = {
  labels: TuryMessages['scheduler']
  locale: string
  timeFormat?: string
  timeZone?: string
}

/** What a slot says, wherever it is drawn. */
export type SchedulerSlotText = {
  capacityText?: string
  days: SchedulerDays
  full: boolean
  name: string // the whole story: title, resource, when, capacity
  startTime: string
  time: string // "14:00–15:00"
  tone: SchedulerSlotTone
}

export function describeSlot(
  slot: SchedulerSlot,
  format: SchedulerFormat,
  options: {
    resourceLabel?: string
    withDays?: boolean // name the days of a slot that runs over several
  } = {},
): SchedulerSlotText {
  const { labels, locale, timeFormat, timeZone } = format
  const days = slotDays(slot, timeZone)
  const seats = occupancy(slot.booked, slot.capacity)
  const full = Boolean(seats?.full)
  const capacityText = seats
    ? labels.capacity(seats.booked, seats.capacity)
    : undefined
  const startMinutes = zonedMoment(slot.startsAt, timeZone).minutes
  const endMinutes = zonedMoment(slot.endsAt, timeZone).minutes
  const time = formatSpan(
    {
      endMinutes,
      startMinutes,
    },
    locale,
    timeFormat,
  )
  const shortDay = (day: string) =>
    formatDay(day, locale, {
      day: 'numeric',
      month: 'short',
    })
  const isLong = days.first !== days.last
  const startTime = formatMinutes(startMinutes, locale, timeFormat)
  const endDay = zonedMoment(slot.endsAt, timeZone).day
  const longTime = `${shortDay(days.first)}, ${startTime} – ${shortDay(endDay)}, ${formatMinutes(endMinutes, locale, timeFormat)}`
  const longDays = `${shortDay(days.first)} – ${shortDay(days.last)}`
  const when = slot.allDay
    ? [isLong ? longDays : undefined, labels.allDay]
    : [isLong && options.withDays ? longTime : time]

  return {
    capacityText,
    days,
    full,
    name: [
      slot.title,
      options.resourceLabel,
      ...when,
      capacityText,
      full ? labels.full : undefined,
    ]
      .filter(Boolean)
      .join(', '),
    startTime,
    time,
    tone: full ? 'muted' : (slot.tone ?? 'neutral'),
  }
}

type SchedulerSlotBoxProps = {
  children: ReactNode
  continuesAfter?: boolean
  continuesBefore?: boolean
  mover?: SchedulerMover // absent where a slot cannot be moved from
  moveInstructionsId?: string
  onSlotSelect?: (slotId: string) => void
  origin?: SchedulerCell // the cell it is taken by when no pointer says which
  part: 'segment' | 'slot'
  slot: SchedulerSlot
  text: SchedulerSlotText
}

/** The painted box of a slot: a button when it answers to something. */
export function SchedulerSlotBox({
  children,
  continuesAfter,
  continuesBefore,
  mover,
  moveInstructionsId,
  onSlotSelect,
  origin,
  part,
  slot,
  text,
}: SchedulerSlotBoxProps) {
  const movable = Boolean(origin && mover?.isMovable(slot))
  const interactive = Boolean(onSlotSelect) || movable
  const className = styles({
    interactive,
    lifted: mover?.movingSlot?.id === slot.id,
    movable,
    tone: text.tone,
  })[part]()
  const published = {
    'data-continues-after': continuesAfter ? '' : undefined,
    'data-continues-before': continuesBefore ? '' : undefined,
    'data-full': text.full ? '' : undefined,
    'data-slot-id': slot.id,
    'data-testid': 'scheduler-slot',
    'data-tone': text.tone,
  }

  if (!interactive) {
    return (
      <div className={className} {...published}>
        {children}
      </div>
    )
  }

  return (
    <ButtonPrimitive
      className={className}
      onClick={() => {
        if (!mover?.shouldIgnoreClick()) {
          onSlotSelect?.(slot.id)
        }
      }}
      {...(movable && mover && origin
        ? {
            'aria-describedby': moveInstructionsId,
            'aria-keyshortcuts': 'M',
            onKeyDown: (event) => mover.onSlotKeyDown(event, slot, origin),
            onPointerDown: (event) =>
              mover.onSlotPointerDown(event, slot, origin),
          }
        : {})}
      {...published}
    >
      {children}
    </ButtonPrimitive>
  )
}

/** What a bar shows: its title, after the hour it starts at when it has one. */
export function SchedulerSegmentContent({
  showTime,
  slot,
  text,
}: {
  showTime: boolean
  slot: SchedulerSlot
  text: SchedulerSlotText
}) {
  const style = styles()

  return (
    <>
      <span className={style.slotName()}>{text.name}</span>
      {showTime ? (
        <span aria-hidden="true" className={style.segmentTime()}>
          {text.startTime}
        </span>
      ) : null}
      <span aria-hidden="true" className={style.segmentTitle()}>
        {slot.title}
      </span>
    </>
  )
}
