import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { styles } from './scheduler.shared'
import type {
  SchedulerHours,
  SchedulerMove,
  SchedulerProps,
  SchedulerSlot,
  SchedulerSnapMinutes,
} from './scheduler.types'
import {
  cellCount,
  cellMinutes,
  cellRange,
  clipToHours,
  formatDay,
  formatDays,
  formatMinutes,
  formatSpan,
  layoutLanes,
  normalizeHours,
  placeMinute,
  placeSpan,
  type SchedulerMoment,
  type SchedulerSpan,
  shiftSlot,
  slotDays,
  spanOnDay,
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
  SchedulerSlotBox,
  type SchedulerSlotText,
} from './scheduler-slot'
import { type SchedulerCell, useSlotMove } from './use-slot-move'

/** One drawn column: a day of the week, the day itself, or a resource on it. */
type SchedulerColumn = {
  day: string
  isToday: boolean
  key: string
  name: string // accessible: "Monday, November 23" or the resource's label
  resourceId?: string
  resourceLabel?: string
  weekday: string
  dayNumber: string
}

/** A slot as drawn in one column. */
type SchedulerPlacedSlot = {
  clipped: SchedulerSpan
  lane: number
  lanes: number
  meta: string
  slot: SchedulerSlot
  text: SchedulerSlotText
}

/** A range being picked: a column and the two cells it runs between. */
type SchedulerSelection = {
  anchorRow: number
  column: number
  focusRow: number
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

type SchedulerTimeGridProps = Pick<
  SchedulerProps,
  'onRangeSelect' | 'onSlotMove' | 'onSlotSelect' | 'resources' | 'slots'
> & {
  announce: (text: string) => void
  navigations: number // grows each time the toolbar is used
  days: string[]
  format: SchedulerFormat
  hours: SchedulerHours
  snapMinutes: SchedulerSnapMinutes
  titleId: string
  today: SchedulerMoment
  view: 'day' | 'week'
}

/** The week and the day: hours down the side, one column per day or resource. */
export function SchedulerTimeGrid({
  announce,
  days,
  format,
  hours,
  navigations,
  onRangeSelect,
  onSlotMove,
  onSlotSelect,
  resources,
  slots,
  snapMinutes,
  titleId,
  today,
  view,
}: SchedulerTimeGridProps) {
  const { labels, locale, timeFormat, timeZone } = format
  const baseId = useId()
  const instructionsId = `${baseId}-instructions`
  const moveInstructionsId = `${baseId}-move`
  const selectable = Boolean(onRangeSelect)
  const range = `${view}:${days[0] ?? ''}`

  const drawnHours = useMemo(
    () => normalizeHours(hours),
    [hours.from, hours.to],
  )
  const rowCount = cellCount(drawnHours, snapMinutes)
  const columns = useMemo<SchedulerColumn[]>(() => {
    const describe = (day: string) => ({
      dayNumber: formatDay(day, locale, {
        day: 'numeric',
      }),
      isToday: day === today.day,
      name: formatDay(day, locale, {
        day: 'numeric',
        month: 'long',
        weekday: 'long',
      }),
      weekday: formatDay(day, locale, {
        weekday: 'short',
      }),
    })

    if (view === 'day' && resources && resources.length > 0) {
      const day = days[0] ?? ''

      return resources.map((resource) => ({
        ...describe(day),
        day,
        key: `${day}-${resource.id}`,
        name: resource.label,
        resourceId: resource.id,
        resourceLabel: resource.label,
      }))
    }

    return days.map((day) => ({
      ...describe(day),
      day,
      key: day,
    }))
  }, [days, locale, resources, today.day, view])

  const resourceLabels = useMemo(
    () =>
      new Map(
        (resources ?? []).map((resource) => [resource.id, resource.label]),
      ),
    [resources],
  )

  const placed = useMemo(
    () =>
      columns.map((column) => {
        const drawn: Omit<SchedulerPlacedSlot, 'lane' | 'lanes'>[] = []

        for (const slot of slots) {
          const isElsewhere =
            column.resourceId !== undefined &&
            slot.resourceId !== column.resourceId

          if (slot.allDay || isElsewhere) {
            continue
          }

          const span = spanOnDay(
            slot.startsAt,
            slot.endsAt,
            column.day,
            timeZone,
          )
          const clipped = span ? clipToHours(span, drawnHours) : null

          if (!clipped) {
            continue
          }

          const resourceLabel =
            column.resourceId === undefined
              ? resourceLabels.get(slot.resourceId ?? '')
              : undefined
          const text = describeSlot(slot, format, {
            resourceLabel,
          })

          drawn.push({
            clipped,
            meta: resourceLabel ? `${text.time} · ${resourceLabel}` : text.time,
            slot,
            text,
          })
        }

        const lanes = layoutLanes(
          drawn.map((entry) => ({
            ...entry.clipped,
            id: entry.slot.id,
          })),
        )

        return drawn
          .map((entry) => ({
            ...entry,
            ...(lanes.get(entry.slot.id) ?? {
              lane: 0,
              lanes: 1,
            }),
          }))
          .sort(
            (first, second) =>
              first.clipped.startMinutes - second.clipped.startMinutes ||
              first.lane - second.lane,
          )
      }),
    [columns, drawnHours, format, resourceLabels, slots, timeZone],
  )

  // The days, or the resources of one day, that all-day slots are laid over.
  const allDay = useMemo(
    () =>
      layOut(
        slots
          .filter((slot) => slot.allDay)
          .map((slot) => {
            const byResource = columns[0]?.resourceId !== undefined
            const text = describeSlot(slot, format, {
              resourceLabel: byResource
                ? undefined
                : resourceLabels.get(slot.resourceId ?? ''),
            })
            const segment = segmentOnDays(slot, text, days)

            if (!segment || !byResource) {
              return segment
            }

            const column = columns.findIndex(
              (candidate) => candidate.resourceId === slot.resourceId,
            )

            return column === -1
              ? null
              : {
                  ...segment,
                  first: column,
                  last: column,
                }
          }),
      ),
    [columns, days, format, resourceLabels, slots],
  )
  const allDayLanes = Math.max(0, ...allDay.map((segment) => segment.lane + 1))

  const mover = useSlotMove({
    announce,
    canceledText: labels.moveCanceled,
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
        [
          view === 'day'
            ? resourceLabels.get(move.resourceId ?? '')
            : undefined,
          formatDays(
            slot.allDay
              ? text.days
              : {
                  first: text.days.first,
                  last: text.days.first,
                },
            locale,
          ),
          slot.allDay ? undefined : text.time,
        ]
          .filter(Boolean)
          .join(', '),
      )
    },
    onSlotMove,
    range,
    resolveCell: (slot, origin, target) => {
      const span = placed[origin.column]?.find(
        (entry) => entry.slot.id === slot.id,
      )?.clipped
      // The part on screen stays on screen: a slot is not lost past the hours.
      const up = span
        ? Math.floor((span.startMinutes - drawnHours.from * 60) / snapMinutes)
        : 0
      const down = span
        ? Math.floor((drawnHours.to * 60 - span.endMinutes) / snapMinutes)
        : 0

      return {
        column: clamp(target.column, 0, columns.length - 1),
        row: clamp(target.row, origin.row - up, origin.row + down),
      }
    },
    resolveMove: (slot, origin, target): SchedulerMove => {
      const from = columns[origin.column]
      const to = columns[target.column]
      const byResource = to?.resourceId !== undefined
      const resourceId = byResource ? to.resourceId : slot.resourceId

      return {
        ...shiftSlot(
          slot,
          {
            days: byResource
              ? 0
              : days.indexOf(to?.day ?? '') - days.indexOf(from?.day ?? ''),
            minutes: (target.row - origin.row) * snapMinutes,
          },
          timeZone,
        ),
        ...(resourceId === undefined
          ? {}
          : {
              resourceId,
            }),
        slotId: slot.id,
      }
    },
    slots,
    step: ({ column, row }, key) => ({
      column:
        column + (key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0),
      row: row + (key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0),
    }),
  })
  const targetDays =
    mover.move && mover.movingSlot?.allDay
      ? slotDays(mover.move, timeZone)
      : null

  const isAllDayTarget = (column: SchedulerColumn, index: number) =>
    targetDays !== null &&
    (column.resourceId === undefined
      ? column.day >= targetDays.first && column.day <= targetDays.last
      : index === mover.target?.column)

  /** What a moving slot would take of a column. */
  const ghostOf = (column: SchedulerColumn, index: number) => {
    const isElsewhere =
      column.resourceId !== undefined && index !== mover.target?.column

    if (!mover.move || mover.movingSlot?.allDay || isElsewhere) {
      return null
    }

    const span = spanOnDay(
      mover.move.startsAt,
      mover.move.endsAt,
      column.day,
      timeZone,
    )

    return span ? clipToHours(span, drawnHours) : null
  }

  const todayColumn = columns.findIndex((column) => column.isToday)
  const nowPosition = placeMinute(today.minutes, drawnHours)

  const [active, setActive] = useState<SchedulerCell>({
    column: Math.max(0, todayColumn),
    row: 0,
  })
  const activeColumn = clamp(active.column, 0, columns.length - 1)
  const activeRow = clamp(active.row, 0, rowCount - 1)
  const [selection, setSelection] = useState<SchedulerSelection | null>(null)
  const selectionRef = useRef(selection)
  selectionRef.current = selection
  const draggingRef = useRef(false)
  const [isPicking, setIsPicking] = useState(false)
  const focusRequestRef = useRef(false)
  const cellRefs = useRef(new Map<string, HTMLDivElement>())

  useLayoutEffect(() => {
    if (!focusRequestRef.current) {
      return
    }

    focusRequestRef.current = false
    cellRefs.current.get(`${activeColumn}:${activeRow}`)?.focus()
  })

  const rangeText = (current: SchedulerSelection) => {
    const column = columns[current.column]
    const span = cellRange(
      current.anchorRow,
      current.focusRow,
      drawnHours,
      snapMinutes,
    )

    return `${column?.name ?? ''}, ${formatSpan(span, locale, timeFormat)}`
  }

  const updateSelection = (next: SchedulerSelection | null) => {
    selectionRef.current = next
    setSelection(next)

    if (next) {
      announce(labels.selecting(rangeText(next)))
    }
  }

  const commit = (current: SchedulerSelection) => {
    const column = columns[current.column]

    updateSelection(null)

    if (!column) {
      return
    }

    const span = cellRange(
      current.anchorRow,
      current.focusRow,
      drawnHours,
      snapMinutes,
    )

    onRangeSelect?.({
      endsAt: zonedInstant(column.day, span.endMinutes, timeZone),
      startsAt: zonedInstant(column.day, span.startMinutes, timeZone),
      ...(column.resourceId === undefined
        ? {}
        : {
            resourceId: column.resourceId,
          }),
    })
  }

  const commitRef = useRef(commit)
  commitRef.current = commit

  // A drag ends wherever the pointer is let go, inside the grid or not.
  useEffect(() => {
    const finish = () => {
      if (!draggingRef.current) {
        return
      }

      draggingRef.current = false
      setIsPicking(false)

      const current = selectionRef.current

      if (current) {
        commitRef.current(current)
      }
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

  // The toolbar was used: what was being picked belonged to the last.
  useEffect(() => {
    draggingRef.current = false
    setIsPicking(false)
    selectionRef.current = null
    setSelection(null)
  }, [navigations, range])

  const moveTo = (column: number, row: number) => {
    focusRequestRef.current = true
    setActive({
      column,
      row,
    })
  }

  const handleCellPointerDown = (
    event: PointerEvent<HTMLDivElement>,
    column: number,
    row: number,
  ) => {
    if (!selectable || event.button !== 0) {
      return
    }

    // A touch captures the pointer on the cell it began on, which would keep
    // every other cell from hearing it enter.
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }

    draggingRef.current = true
    setIsPicking(true)
    setActive({
      column,
      row,
    })
    updateSelection({
      anchorRow: row,
      column,
      focusRow: row,
    })
  }

  const handleCellPointerEnter = (column: number, row: number) => {
    const current = selectionRef.current

    if (
      !draggingRef.current ||
      !current ||
      current.column !== column ||
      current.focusRow === row
    ) {
      return
    }

    updateSelection({
      ...current,
      focusRow: row,
    })
  }

  const handleCellKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    column: number,
    row: number,
  ) => {
    const ownSelection =
      selection && selection.column === column
        ? selection
        : {
            anchorRow: row,
            column,
            focusRow: row,
          }

    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowDown': {
        const nextRow = clamp(
          row + (event.key === 'ArrowUp' ? -1 : 1),
          0,
          rowCount - 1,
        )

        updateSelection(
          event.shiftKey
            ? {
                ...ownSelection,
                focusRow: nextRow,
              }
            : null,
        )
        moveTo(column, nextRow)
        break
      }
      case 'ArrowLeft':
      case 'ArrowRight': {
        updateSelection(null)
        moveTo(
          clamp(
            column + (event.key === 'ArrowLeft' ? -1 : 1),
            0,
            columns.length - 1,
          ),
          row,
        )
        break
      }
      case 'Home':
      case 'End': {
        updateSelection(null)
        moveTo(column, event.key === 'Home' ? 0 : rowCount - 1)
        break
      }
      case 'Enter':
      case ' ': {
        commit(ownSelection)
        break
      }
      case 'Escape': {
        if (!selection) {
          return
        }

        updateSelection(null)
        break
      }
      default:
        return
    }

    event.preventDefault()
  }

  const isSelected = (column: number, row: number) => {
    if (!selection || selection.column !== column) {
      return false
    }

    const low = Math.min(selection.anchorRow, selection.focusRow)
    const high = Math.max(selection.anchorRow, selection.focusRow)

    return row >= low && row <= high
  }

  const slotsStyle = styles({
    moving: Boolean(mover.movingSlot),
    passive: isPicking || Boolean(mover.movingSlot),
    selectable,
    snapMinutes: String(snapMinutes) as '15' | '30',
    view,
  })
  const canvasStyle = {
    '--scheduler-all-day-height':
      allDayLanes > 0 ? `${allDayLanes * SEGMENT_LANE_REM + 0.25}rem` : '0rem',
    '--scheduler-column-count': String(columns.length),
  } as CSSProperties
  const stepsPerHour = 60 / snapMinutes

  // Picking is on: the background is a grid of named cells. Picking is off:
  // it is drawing only, and the slot lists carry everything there is to read.
  const gridSemantics = selectable
    ? {
        'aria-describedby': instructionsId,
        'aria-labelledby': titleId,
        role: 'grid',
      }
    : {
        'aria-hidden': true,
      }

  const renderSlotContent = (entry: SchedulerPlacedSlot): ReactNode => (
    <>
      <span className={slotsStyle.slotName()}>{entry.text.name}</span>
      <span aria-hidden="true" className={slotsStyle.slotTitle()}>
        {entry.slot.title}
      </span>
      <span aria-hidden="true" className={slotsStyle.slotDetails()}>
        <span className={slotsStyle.slotMeta()}>{entry.meta}</span>
        {entry.text.capacityText ? (
          <span className={slotsStyle.slotCapacity()}>
            {entry.text.capacityText}
          </span>
        ) : null}
      </span>
    </>
  )

  return (
    <div
      ref={mover.bodyRef}
      className={slotsStyle.body()}
      data-testid="scheduler-body"
    >
      <div className={slotsStyle.canvas()} style={canvasStyle}>
        <div className={slotsStyle.grid()} {...gridSemantics}>
          <div
            className={slotsStyle.headerRow()}
            role={selectable ? 'row' : undefined}
          >
            <div aria-hidden="true" className={slotsStyle.corner()} />
            {columns.map((column) => {
              const headerStyle = styles({
                today: column.isToday && column.resourceId === undefined,
              })

              return (
                <div
                  className={slotsStyle.columnHeader()}
                  data-testid="scheduler-column-header"
                  data-today={column.isToday ? '' : undefined}
                  key={column.key}
                  role={selectable ? 'columnheader' : undefined}
                >
                  <span className={slotsStyle.columnName()}>{column.name}</span>
                  {column.resourceLabel ? (
                    <span
                      aria-hidden="true"
                      className={slotsStyle.columnResource()}
                    >
                      {column.resourceLabel}
                    </span>
                  ) : (
                    <>
                      <span
                        aria-hidden="true"
                        className={headerStyle.columnWeekday()}
                      >
                        {column.weekday}
                      </span>
                      <span
                        aria-hidden="true"
                        className={headerStyle.columnDay()}
                      >
                        {column.dayNumber}
                      </span>
                    </>
                  )}
                </div>
              )
            })}
          </div>

          {allDayLanes > 0 ? (
            <div aria-hidden="true" className={slotsStyle.allDayRow()}>
              <div className={slotsStyle.allDayLabel()}>{labels.allDay}</div>
              {columns.map((column, columnIndex) => (
                <div
                  className={slotsStyle.allDayCell()}
                  data-scheduler-cell={`${columnIndex}:0`}
                  data-target={
                    isAllDayTarget(column, columnIndex) ? '' : undefined
                  }
                  data-testid="scheduler-all-day-cell"
                  key={column.key}
                  onPointerEnter={() =>
                    mover.onCellEnter({
                      column: columnIndex,
                      row: mover.target?.row ?? 0,
                    })
                  }
                />
              ))}
            </div>
          ) : null}

          <div
            className={slotsStyle.rows()}
            role={selectable ? 'rowgroup' : undefined}
          >
            {Array.from(
              {
                length: rowCount,
              },
              (_, row) => {
                const minutes = cellMinutes(row, drawnHours, snapMinutes)
                const time = formatMinutes(minutes, locale, timeFormat)
                const hourStart = row % stepsPerHour === 0

                return (
                  <div
                    className={styles({
                      hourStart,
                      snapMinutes: String(snapMinutes) as '15' | '30',
                      view,
                    }).row()}
                    data-hour-start={hourStart ? '' : undefined}
                    key={minutes}
                    role={selectable ? 'row' : undefined}
                  >
                    <div aria-hidden="true" className={slotsStyle.time()}>
                      {hourStart ? time : null}
                    </div>
                    {columns.map((column, columnIndex) => {
                      const isActive =
                        columnIndex === activeColumn && row === activeRow

                      return (
                        <div
                          className={slotsStyle.cell()}
                          data-scheduler-cell={`${columnIndex}:${row}`}
                          data-testid="scheduler-cell"
                          key={column.key}
                          onPointerEnter={() => {
                            handleCellPointerEnter(columnIndex, row)
                            mover.onCellEnter({
                              column: columnIndex,
                              row,
                            })
                          }}
                          ref={(node) => {
                            const key = `${columnIndex}:${row}`

                            if (node) {
                              cellRefs.current.set(key, node)
                            } else {
                              cellRefs.current.delete(key)
                            }
                          }}
                          {...(selectable
                            ? {
                                'aria-label': `${column.name}, ${time}`,
                                'aria-selected': isSelected(columnIndex, row),
                                onFocus: () =>
                                  setActive({
                                    column: columnIndex,
                                    row,
                                  }),
                                onKeyDown: (
                                  event: KeyboardEvent<HTMLDivElement>,
                                ) => handleCellKeyDown(event, columnIndex, row),
                                onPointerDown: (
                                  event: PointerEvent<HTMLDivElement>,
                                ) =>
                                  handleCellPointerDown(
                                    event,
                                    columnIndex,
                                    row,
                                  ),
                                role: 'gridcell',
                                tabIndex: isActive ? 0 : -1,
                              }
                            : {})}
                        />
                      )
                    })}
                  </div>
                )
              },
            )}
          </div>
        </div>

        {allDayLanes > 0 ? (
          <div
            className={slotsStyle.allDayLayer()}
            data-testid="scheduler-all-day"
          >
            <SchedulerSegments
              passive={isPicking}
              columns={columns}
              mover={mover}
              moveInstructionsId={moveInstructionsId}
              onSlotSelect={onSlotSelect}
              originOf={(column) => ({
                column,
                row: 0,
              })}
              segments={allDay}
              top={0.125}
            />
          </div>
        ) : null}

        <div className={slotsStyle.columns()}>
          {columns.map((column, columnIndex) => {
            const entries = placed[columnIndex] ?? []
            const ghost = ghostOf(column, columnIndex)
            const ghostPosition = ghost ? placeSpan(ghost, drawnHours) : null

            return (
              <div
                className={slotsStyle.column()}
                data-column={column.key}
                data-testid="scheduler-column"
                data-today={column.isToday ? '' : undefined}
                key={column.key}
              >
                {column.isToday && nowPosition !== null ? (
                  <div
                    aria-hidden="true"
                    className={slotsStyle.nowLine()}
                    data-testid="scheduler-now-line"
                    style={{
                      top: `${nowPosition}%`,
                    }}
                  />
                ) : null}
                {entries.length > 0 ? (
                  <ul
                    aria-label={column.name}
                    className={slotsStyle.slotList()}
                  >
                    {entries.map((entry) => {
                      const position = placeSpan(entry.clipped, drawnHours)
                      return (
                        <li
                          className={slotsStyle.slotItem()}
                          key={entry.slot.id}
                          style={{
                            height: `${position.height}%`,
                            insetInlineStart: `${(entry.lane / entry.lanes) * 100}%`,
                            top: `${position.top}%`,
                            width: `${100 / entry.lanes}%`,
                          }}
                        >
                          <SchedulerSlotBox
                            moveInstructionsId={moveInstructionsId}
                            mover={mover}
                            onSlotSelect={onSlotSelect}
                            origin={{
                              column: columnIndex,
                              row: Math.floor(
                                (entry.clipped.startMinutes -
                                  drawnHours.from * 60) /
                                  snapMinutes,
                              ),
                            }}
                            part="slot"
                            slot={entry.slot}
                            text={entry.text}
                          >
                            {renderSlotContent(entry)}
                          </SchedulerSlotBox>
                        </li>
                      )
                    })}
                  </ul>
                ) : null}
                {ghostPosition && mover.move && mover.movingSlot ? (
                  <div
                    aria-hidden="true"
                    className={slotsStyle.ghost()}
                    data-testid="scheduler-ghost"
                    style={{
                      height: `${ghostPosition.height}%`,
                      top: `${ghostPosition.top}%`,
                    }}
                  >
                    <span className={slotsStyle.ghostTitle()}>
                      {mover.movingSlot.title}
                    </span>
                    <span className={slotsStyle.ghostTime()}>
                      {
                        describeSlot(
                          {
                            ...mover.movingSlot,
                            ...mover.move,
                          },
                          format,
                        ).time
                      }
                    </span>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
      {selectable ? (
        <span className={slotsStyle.instructions()} id={instructionsId}>
          {labels.instructions}
        </span>
      ) : null}
      {onSlotMove ? (
        <span className={slotsStyle.instructions()} id={moveInstructionsId}>
          {labels.moveInstructions}
        </span>
      ) : null}
    </div>
  )
}
