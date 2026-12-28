import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import { Popover } from '@/components/popover'

import { styles } from './scheduler.shared'
import type { SchedulerMove, SchedulerProps } from './scheduler.types'
import {
  addDays,
  compareSegments,
  formatDay,
  formatDays,
  type SchedulerDays,
  shiftSlot,
  slotDays,
  zonedInstant,
} from './scheduler.utils'
import {
  layOut,
  SchedulerSegments,
  SEGMENT_LANE_REM,
  segmentOnDays,
} from './scheduler-segments'
import {
  describeSlot,
  type SchedulerFormat,
  SchedulerSegmentContent,
  SchedulerSlotBox,
} from './scheduler-slot'
import { useSlotMove } from './use-slot-move'

const DAYS_PER_WEEK = 7
const DAY_NUMBER_REM = 2
const MORE_REM = 1.375

type SchedulerMonthProps = Pick<
  SchedulerProps,
  'onRangeSelect' | 'onSlotMove' | 'onSlotSelect' | 'resources' | 'slots'
> & {
  anchorDay: string
  announce: (text: string) => void
  navigations: number // grows each time the toolbar is used
  days: string[]
  format: SchedulerFormat
  maxSlotsPerDay: number
  titleId: string
  today: string
}

/** Days being picked, as places in the days drawn. */
type DaySelection = {
  anchor: number
  focus: number
}

export function SchedulerMonth({
  anchorDay,
  announce,
  days,
  format,
  maxSlotsPerDay,
  navigations,
  onRangeSelect,
  onSlotMove,
  onSlotSelect,
  resources,
  slots,
  titleId,
  today,
}: SchedulerMonthProps) {
  const { labels, locale, timeZone } = format
  const baseId = useId()
  const instructionsId = `${baseId}-instructions`
  const moveInstructionsId = `${baseId}-move`
  const selectable = Boolean(onRangeSelect)
  const limit = Math.max(1, Math.floor(maxSlotsPerDay))
  const lastIndex = days.length - 1
  const range = days[0] ?? ''

  const dayNames = useMemo(
    () =>
      days.map((day) =>
        formatDays(
          {
            first: day,
            last: day,
          },
          locale,
        ),
      ),
    [days, locale],
  )

  const weeks = useMemo(() => {
    const resourceLabels = new Map(
      (resources ?? []).map((resource) => [resource.id, resource.label]),
    )
    const described = slots.map((slot) => ({
      slot,
      text: describeSlot(slot, format, {
        resourceLabel: resourceLabels.get(slot.resourceId ?? ''),
        withDays: true,
      }),
    }))

    return Array.from(
      {
        length: Math.ceil(days.length / DAYS_PER_WEEK),
      },
      (_, week) => {
        const offset = week * DAYS_PER_WEEK
        const weekDays = days.slice(offset, offset + DAYS_PER_WEEK)
        const segments = described
          .map(({ slot, text }) => segmentOnDays(slot, text, weekDays))
          .filter((segment) => segment !== null)
          .sort(compareSegments)

        return {
          days: weekDays,
          offset,
          segments,
          shown: layOut(segments, limit),
        }
      },
    )
  }, [days, format, limit, resources, slots])

  const mover = useSlotMove({
    announce,
    canceledText: labels.moveCanceled,
    fallbackFocus: (target) => `[data-scheduler-more="${target.column}"]`,
    describe: (slot, move) => {
      const text = describeSlot(
        {
          ...slot,
          ...move,
        },
        format,
      )

      return labels.moving(
        slot.title,
        slot.allDay
          ? formatDays(text.days, locale)
          : `${formatDays(text.days, locale)}, ${text.time}`,
      )
    },
    onSlotMove,
    range: `${range}:${days.length}`,
    resolveCell: (_, __, target) => ({
      column: Math.min(lastIndex, Math.max(0, target.column)),
      row: 0,
    }),
    resolveMove: (slot, origin, target): SchedulerMove => ({
      ...shiftSlot(
        slot,
        {
          days: target.column - origin.column,
          minutes: 0,
        },
        timeZone,
      ),
      ...(slot.resourceId === undefined
        ? {}
        : {
            resourceId: slot.resourceId,
          }),
      slotId: slot.id,
    }),
    slots,
    step: (cell, key) => ({
      column: stepDay(cell.column, key, lastIndex),
      row: 0,
    }),
  })
  const targetDays: SchedulerDays | null = mover.move
    ? slotDays(mover.move, timeZone)
    : null

  const [openDay, setOpenDay] = useState<string | null>(null)
  const openDayRef = useRef(openDay)
  openDayRef.current = openDay
  const dismissingRef = useRef(false)
  const isMoving = mover.movingSlot !== null

  // A slot taken from the popup goes over the days the popup covers.
  useEffect(() => {
    if (isMoving) {
      setOpenDay(null)
    }
  }, [isMoving])

  // Read ahead of the popup, which is closed by the time a day hears a press:
  // that press dismisses the popup, it does not pick the day.
  useEffect(() => {
    const handlePointerDown = () => {
      dismissingRef.current = openDayRef.current !== null
    }

    window.addEventListener('pointerdown', handlePointerDown, true)

    return () =>
      window.removeEventListener('pointerdown', handlePointerDown, true)
  }, [])

  const [active, setActive] = useState<string | null>(null)
  const activeIndex = Math.max(
    0,
    days.indexOf(
      active && days.includes(active)
        ? active
        : days.includes(today) && today.slice(0, 7) === anchorDay.slice(0, 7)
          ? today
          : anchorDay,
    ),
  )
  const [selection, setSelection] = useState<DaySelection | null>(null)
  const selectionRef = useRef(selection)
  const draggingRef = useRef(false)
  const [isPicking, setIsPicking] = useState(false)
  const focusRequestRef = useRef(false)
  const cellRefs = useRef(new Map<string, HTMLDivElement>())

  useLayoutEffect(() => {
    if (focusRequestRef.current) {
      focusRequestRef.current = false
      cellRefs.current.get(days[activeIndex] ?? '')?.focus()
    }
  })

  const daysOf = ({ anchor, focus }: DaySelection): SchedulerDays => ({
    first: days[Math.min(anchor, focus)] ?? '',
    last: days[Math.max(anchor, focus)] ?? '',
  })

  const updateSelection = (next: DaySelection | null) => {
    selectionRef.current = next
    setSelection(next)

    if (next) {
      announce(labels.selecting(formatDays(daysOf(next), locale)))
    }
  }

  const commit = (current: DaySelection) => {
    const picked = daysOf(current)

    updateSelection(null)
    onRangeSelect?.({
      allDay: true,
      endsAt: zonedInstant(addDays(picked.last, 1), 0, timeZone),
      startsAt: zonedInstant(picked.first, 0, timeZone),
    })
  }

  const commitRef = useRef(commit)
  commitRef.current = commit

  // A drag ends wherever the pointer is let go, inside the grid or not.
  useEffect(() => {
    const finish = () => {
      const current = selectionRef.current

      if (draggingRef.current && current) {
        commitRef.current(current)
      }

      draggingRef.current = false
      setIsPicking(false)
    }

    const cancel = () => {
      if (draggingRef.current) {
        draggingRef.current = false
        setIsPicking(false)
        selectionRef.current = null
        setSelection(null)
      }
    }

    document.addEventListener('pointerup', finish)
    document.addEventListener('pointercancel', cancel)

    return () => {
      document.removeEventListener('pointerup', finish)
      document.removeEventListener('pointercancel', cancel)
    }
  }, [])

  // The toolbar was used: what was picked and opened belonged to the last.
  useEffect(() => {
    selectionRef.current = null
    draggingRef.current = false
    setIsPicking(false)
    setSelection(null)
    setOpenDay(null)
  }, [navigations, range])

  const handleCellPointerDown = (
    event: PointerEvent<HTMLDivElement>,
    index: number,
  ) => {
    if (event.button !== 0 || dismissingRef.current) {
      return
    }

    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    draggingRef.current = true
    setIsPicking(true)
    setActive(days[index] ?? null)
    updateSelection({
      anchor: index,
      focus: index,
    })
  }

  const handleCellPointerEnter = (index: number) => {
    const current = selectionRef.current

    if (draggingRef.current && current && current.focus !== index) {
      updateSelection({
        ...current,
        focus: index,
      })
    }
  }

  const handleCellKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    index: number,
  ) => {
    const own = selection ?? {
      anchor: index,
      focus: index,
    }

    if (event.key === 'Enter' || event.key === ' ') {
      commit(own)
    } else if (event.key === 'Escape') {
      if (!selection) {
        return
      }

      updateSelection(null)
    } else {
      const next = stepDay(index, event.key, lastIndex)
      const isKnown =
        event.key.startsWith('Arrow') ||
        event.key === 'Home' ||
        event.key === 'End'

      if (!isKnown) {
        return
      }

      updateSelection(
        event.shiftKey
          ? {
              ...own,
              focus: next,
            }
          : null,
      )
      focusRequestRef.current = true
      setActive(days[next] ?? null)
    }

    event.preventDefault()
  }

  const isSelected = (index: number) =>
    selection !== null &&
    index >= Math.min(selection.anchor, selection.focus) &&
    index <= Math.max(selection.anchor, selection.focus)

  const style = styles({
    moving: Boolean(mover.movingSlot),
    passive: isPicking || Boolean(mover.movingSlot),
    selectable,
    view: 'month',
  })
  const monthStyle = {
    '--scheduler-month-week-height': `${DAY_NUMBER_REM + limit * SEGMENT_LANE_REM + MORE_REM}rem`,
  } as CSSProperties

  const renderMore = (week: (typeof weeks)[number], column: number) => {
    const day = week.days[column] ?? ''
    const name = dayNames[week.offset + column] ?? ''
    const ofDay = week.segments.filter(
      (segment) => segment.first <= column && segment.last >= column,
    )
    const shown = week.shown.filter(
      (segment) => segment.first <= column && segment.last >= column,
    )
    const hidden = ofDay.length - shown.length

    if (hidden === 0) {
      return null
    }

    const more = labels.more(hidden)

    return (
      <div
        className={style.moreItem()}
        style={{
          insetInlineStart: `${(column * 100) / DAYS_PER_WEEK}%`,
          top: `${DAY_NUMBER_REM + limit * SEGMENT_LANE_REM}rem`,
          width: `${100 / DAYS_PER_WEEK}%`,
        }}
      >
        <Popover
          align="start"
          asChild
          content={
            <div
              className={style.morePanel()}
              data-testid="scheduler-day-slots"
            >
              <PopoverPrimitive.Title
                className={style.morePanelTitle()}
                render={<span />}
              >
                {name}
              </PopoverPrimitive.Title>
              <ul aria-label={name} className={style.moreList()}>
                {ofDay.map((segment) => (
                  <li className={style.morePanelItem()} key={segment.slot.id}>
                    <SchedulerSlotBox
                      moveInstructionsId={moveInstructionsId}
                      mover={mover}
                      origin={{
                        column: week.offset + column,
                        row: 0,
                      }}
                      onSlotSelect={
                        onSlotSelect
                          ? (slotId) => {
                              setOpenDay(null)
                              onSlotSelect(slotId)
                            }
                          : undefined
                      }
                      part="segment"
                      slot={segment.slot}
                      text={segment.text}
                    >
                      <SchedulerSegmentContent
                        showTime={!segment.slot.allDay}
                        slot={segment.slot}
                        text={segment.text}
                      />
                    </SchedulerSlotBox>
                  </li>
                ))}
              </ul>
            </div>
          }
          onOpenChange={(open) => setOpenDay(open ? day : null)}
          open={openDay === day}
          padding="none"
          width="md"
        >
          <ButtonPrimitive
            aria-label={`${more}, ${name}`}
            className={style.more()}
            data-scheduler-more={week.offset + column}
            data-testid="scheduler-more"
          >
            {more}
          </ButtonPrimitive>
        </Popover>
      </div>
    )
  }

  // Picking is on: the days are a grid of named cells. Picking is off: they
  // are drawing only, and the slot lists carry everything there is to read.
  const gridSemantics = selectable
    ? {
        'aria-describedby': instructionsId,
        'aria-labelledby': titleId,
        role: 'grid',
      }
    : {}

  return (
    <div
      className={style.body()}
      data-testid="scheduler-body"
      ref={mover.bodyRef}
    >
      <div className={style.canvas()} style={monthStyle}>
        <div className={style.month()} {...gridSemantics}>
          <div
            aria-hidden={selectable ? undefined : true}
            className={style.monthHeader()}
            role={selectable ? 'row' : undefined}
          >
            {days.slice(0, DAYS_PER_WEEK).map((day) => (
              <div
                className={style.columnHeader()}
                data-testid="scheduler-column-header"
                key={day}
                role={selectable ? 'columnheader' : undefined}
              >
                <span className={style.columnName()}>
                  {formatDay(day, locale, {
                    weekday: 'long',
                  })}
                </span>
                <span aria-hidden="true" className={style.columnWeekday()}>
                  {formatDay(day, locale, {
                    weekday: 'short',
                  })}
                </span>
              </div>
            ))}
          </div>
          {weeks.map((week) => (
            <div
              className={style.monthWeek()}
              data-testid="scheduler-week"
              key={week.days[0]}
              role={selectable ? 'rowgroup' : undefined}
            >
              <div
                aria-hidden={selectable ? undefined : true}
                className={style.monthWeekCells()}
                role={selectable ? 'row' : undefined}
              >
                {week.days.map((day, column) => {
                  const index = week.offset + column
                  const isOutside = day.slice(0, 7) !== anchorDay.slice(0, 7)
                  const isToday = day === today
                  const isTarget =
                    targetDays !== null &&
                    day >= targetDays.first &&
                    day <= targetDays.last

                  return (
                    <div
                      className={style.monthCell()}
                      data-outside={isOutside ? '' : undefined}
                      data-scheduler-cell={`${index}:0`}
                      data-target={isTarget ? '' : undefined}
                      data-testid="scheduler-cell"
                      data-today={isToday ? '' : undefined}
                      key={day}
                      onPointerEnter={() => {
                        handleCellPointerEnter(index)
                        mover.onCellEnter({
                          column: index,
                          row: 0,
                        })
                      }}
                      ref={(node) => {
                        if (node) {
                          cellRefs.current.set(day, node)
                        } else {
                          cellRefs.current.delete(day)
                        }
                      }}
                      {...(selectable
                        ? {
                            'aria-label': dayNames[index],
                            'aria-selected': isSelected(index),
                            onFocus: () => setActive(day),
                            onKeyDown: (event: KeyboardEvent<HTMLDivElement>) =>
                              handleCellKeyDown(event, index),
                            onPointerDown: (
                              event: PointerEvent<HTMLDivElement>,
                            ) => handleCellPointerDown(event, index),
                            role: 'gridcell',
                            tabIndex: index === activeIndex ? 0 : -1,
                          }
                        : {})}
                    >
                      <span
                        className={styles({
                          outside: isOutside,
                          today: isToday,
                        }).monthDay()}
                      >
                        {formatDay(day, locale, {
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <div className={style.monthWeeks()}>
          {weeks.map((week) => (
            <div className={style.monthLayer()} key={week.days[0]}>
              <SchedulerSegments
                passive={isPicking}
                after={(column) => renderMore(week, column)}
                columns={week.days.map((day, column) => ({
                  key: day,
                  name: dayNames[week.offset + column] ?? '',
                }))}
                moveInstructionsId={moveInstructionsId}
                mover={mover}
                onSlotSelect={onSlotSelect}
                originOf={(column) => ({
                  column: week.offset + column,
                  row: 0,
                })}
                segments={week.shown}
                top={DAY_NUMBER_REM}
              />
            </div>
          ))}
        </div>
      </div>
      {selectable ? (
        <span className={style.instructions()} id={instructionsId}>
          {labels.monthInstructions}
        </span>
      ) : null}
      {onSlotMove ? (
        <span className={style.instructions()} id={moveInstructionsId}>
          {labels.moveInstructions}
        </span>
      ) : null}
    </div>
  )
}

/** The day a key leads to: a week up or down, a day aside, an end of the week. */
function stepDay(index: number, key: string, lastIndex: number): number {
  const weekStart = index - (index % DAYS_PER_WEEK)
  const next =
    {
      ArrowDown: index + DAYS_PER_WEEK,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index - DAYS_PER_WEEK,
      End: weekStart + DAYS_PER_WEEK - 1,
      Home: weekStart,
    }[key] ?? index

  return next < 0 || next > lastIndex ? index : next
}
