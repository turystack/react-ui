import { Fragment, type ReactNode } from 'react'

import { styles } from './scheduler.shared'
import type { SchedulerSlot } from './scheduler.types'
import {
  layoutSegments,
  type SchedulerDays,
  type SchedulerSegmentSpan,
} from './scheduler.utils'
import {
  SchedulerSegmentContent,
  SchedulerSlotBox,
  type SchedulerSlotText,
} from './scheduler-slot'
import type { SchedulerCell, SchedulerMover } from './use-slot-move'

/** The height of one lane of bars, in rem — `scheduler-segment-item` is as tall. */
export const SEGMENT_LANE_REM = 1.5

/** A slot laid over a row of days, or over one resource. */
export type SchedulerSegment = SchedulerSegmentSpan & {
  continuesAfter: boolean
  continuesBefore: boolean
  lane: number
  slot: SchedulerSlot
  text: SchedulerSlotText
}

/** Where a slot falls on a row of days — null when it touches none of them. */
export function segmentOnDays(
  slot: SchedulerSlot,
  text: SchedulerSlotText,
  days: string[],
): Omit<SchedulerSegment, 'lane'> | null {
  const start = days[0] ?? ''
  const end = days.at(-1) ?? start
  const { first, last }: SchedulerDays = text.days

  if (last < start || first > end) {
    return null
  }

  return {
    bar: Boolean(slot.allDay) || first !== last,
    continuesAfter: last > end,
    continuesBefore: first < start,
    first: Math.max(0, days.indexOf(first)),
    last: last > end ? days.length - 1 : days.indexOf(last),
    slot,
    startsAt: slot.startsAt.getTime(),
    text,
  }
}

export function layOut(
  segments: (Omit<SchedulerSegment, 'lane'> | null)[],
  laneLimit?: number,
): SchedulerSegment[] {
  return layoutSegments(
    segments.filter((segment) => segment !== null),
    laneLimit,
  )
}

type SchedulerSegmentsProps = {
  /** Drawn after the bars of a column: the month's "+2 more". */
  after?: (column: number) => ReactNode
  columns: {
    key: string
    name: string
  }[]
  moveInstructionsId?: string
  mover: SchedulerMover
  onSlotSelect?: (slotId: string) => void
  originOf: (column: number) => SchedulerCell
  passive: boolean // lets the pointer through to the cells below
  segments: SchedulerSegment[]
  top?: number // where the first lane begins, in rem
}

/** Bars over a row of equal columns, listed under the column each begins in. */
export function SchedulerSegments({
  after,
  columns,
  moveInstructionsId,
  mover,
  onSlotSelect,
  originOf,
  passive,
  segments,
  top = 0,
}: SchedulerSegmentsProps) {
  const style = styles({
    passive: passive || Boolean(mover.movingSlot),
  })
  const share = 100 / columns.length

  return columns.map(({ key, name }, column) => {
    const own = segments
      .filter((segment) => segment.first === column)
      .sort((first, second) => first.lane - second.lane)

    return (
      <Fragment key={key}>
        {own.length > 0 ? (
          <ul aria-label={name} className={style.segmentList()}>
            {own.map((segment) => (
              <li
                className={style.segmentItem()}
                key={segment.slot.id}
                style={{
                  insetInlineStart: `${column * share}%`,
                  top: `${top + segment.lane * SEGMENT_LANE_REM}rem`,
                  width: `${(segment.last - segment.first + 1) * share}%`,
                }}
              >
                <SchedulerSlotBox
                  continuesAfter={segment.continuesAfter}
                  continuesBefore={segment.continuesBefore}
                  moveInstructionsId={moveInstructionsId}
                  mover={mover}
                  onSlotSelect={onSlotSelect}
                  origin={originOf(column)}
                  part="segment"
                  slot={segment.slot}
                  text={segment.text}
                >
                  <SchedulerSegmentContent
                    showTime={!segment.slot.allDay && !segment.continuesBefore}
                    slot={segment.slot}
                    text={segment.text}
                  />
                </SchedulerSlotBox>
              </li>
            ))}
          </ul>
        ) : null}
        {after?.(column)}
      </Fragment>
    )
  })
}
