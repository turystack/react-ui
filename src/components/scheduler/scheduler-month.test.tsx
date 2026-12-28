import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FormatProvider } from '@/components/format-provider'
import type { FormatDefaults } from '@/components/format-provider/format-provider.types'

import { Scheduler } from './scheduler'
import type {
  SchedulerMove,
  SchedulerProps,
  SchedulerSlot,
} from './scheduler.types'

const FORMAT: FormatDefaults = {
  locale: 'en-US',
  timeFormat: 'HH:mm',
  timeZone: 'UTC',
}

function slot(
  id: string,
  startsAt: string,
  endsAt: string,
  more: Partial<SchedulerSlot> = {},
): SchedulerSlot {
  return {
    endsAt: new Date(endsAt),
    id,
    startsAt: new Date(startsAt),
    title: id,
    ...more,
  }
}

const YOGA = slot('Yoga', '2026-11-24T14:00:00Z', '2026-11-24T15:00:00Z')
const HOLIDAY = slot(
  'Holiday',
  '2026-11-26T00:00:00Z',
  '2026-11-27T00:00:00Z',
  {
    allDay: true,
  },
)
const RETREAT = slot(
  'Retreat',
  '2026-11-27T00:00:00Z',
  '2026-12-01T00:00:00Z',
  {
    allDay: true,
  },
)

function renderScheduler(
  overrides: Partial<SchedulerProps> = {},
  format: FormatDefaults = FORMAT,
) {
  return render(
    <FormatProvider format={format}>
      <Scheduler
        label="Agenda"
        slots={[YOGA, HOLIDAY, RETREAT]}
        view="month"
        {...overrides}
      />
    </FormatProvider>,
  )
}

/** A scheduler whose owner accepts every move. */
function Accepting({
  onMove,
  slots: initial,
  ...props
}: Partial<SchedulerProps> & {
  onMove: (move: SchedulerMove) => void
  slots: SchedulerSlot[]
}) {
  const [slots, setSlots] = useState(initial)

  return (
    <FormatProvider format={FORMAT}>
      <Scheduler
        label="Agenda"
        {...props}
        onSlotMove={(move) => {
          onMove(move)
          setSlots((current) =>
            current.map((candidate) =>
              candidate.id === move.slotId
                ? {
                    ...candidate,
                    ...move,
                  }
                : candidate,
            ),
          )
        }}
        slots={slots}
      />
    </FormatProvider>
  )
}

const slotButton = (name: RegExp) =>
  screen.getByRole('button', {
    name,
  })

const cellAt = (column: number, row = 0) =>
  document.querySelector(
    `[data-testid="scheduler-cell"][data-scheduler-cell="${column}:${row}"]`,
  ) as HTMLElement

/** Press the slot, travel, pass over a cell and let go — then the click. */
function drag(source: HTMLElement, target: HTMLElement, release = true) {
  fireEvent.pointerDown(source, {
    button: 0,
    clientX: 10,
    clientY: 10,
  })
  fireEvent.pointerMove(document, {
    buttons: 1,
    clientX: 60,
    clientY: 60,
  })
  fireEvent.pointerEnter(target)

  if (release) {
    fireEvent.pointerUp(document)
    fireEvent.click(source)
  }
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['Date'],
  })
  vi.setSystemTime(new Date('2026-11-24T13:10:00Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Scheduler — month', () => {
  it('draws whole weeks, named by the month, with the days of others marked', () => {
    renderScheduler()

    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      'November 2026',
    )
    expect(screen.getAllByTestId('scheduler-week')).toHaveLength(5)
    expect(screen.getAllByTestId('scheduler-cell')).toHaveLength(35)
    expect(document.querySelectorAll('[data-outside]')).toHaveLength(5)
    expect(document.querySelectorAll('[data-today]')).toHaveLength(1)
  })

  it('moves by month and never skips a short one', async () => {
    const onDateChange = vi.fn()
    renderScheduler({
      defaultDate: new Date('2026-01-31T12:00:00Z'),
      onDateChange,
    })

    await userEvent.click(slotButton(/^Next month$/))

    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      'February 2026',
    )
    expect(onDateChange).toHaveBeenCalledWith(new Date('2026-02-28T12:00:00Z'))

    await userEvent.click(slotButton(/^Previous month$/))

    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      'January 2026',
    )
  })

  it('lists the slots of a day by time, and cuts a long one at the week', () => {
    renderScheduler({
      slots: [
        slot('Late', '2026-11-24T18:00:00Z', '2026-11-24T19:00:00Z'),
        YOGA,
        RETREAT,
      ],
    })

    const tuesday = screen.getByRole('list', {
      name: 'Tuesday, November 24',
    })

    expect(
      within(tuesday)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('Yoga, 14:00'),
      expect.stringContaining('Late, 18:00'),
    ])

    const pieces = document.querySelectorAll('[data-slot-id="Retreat"]')

    expect(pieces).toHaveLength(2)
    expect(pieces[0]).toHaveAttribute('data-continues-after')
    expect(pieces[1]).toHaveAttribute('data-continues-before')
    expect(pieces[0]).toHaveTextContent(/Retreat, Nov 27 – Nov 30, All day/)
  })

  it('puts what does not fit behind a button that opens the whole day', async () => {
    const onSlotSelect = vi.fn()
    renderScheduler({
      maxSlotsPerDay: 2,
      onSlotSelect,
      slots: [9, 10, 11, 12].map((hour) =>
        slot(
          `Class ${hour}`,
          `2026-11-24T${String(hour).padStart(2, '0')}:00:00Z`,
          `2026-11-24T${String(hour).padStart(2, '0')}:30:00Z`,
        ),
      ),
    })

    expect(screen.getAllByTestId('scheduler-slot')).toHaveLength(2)

    await userEvent.click(slotButton(/^\+2 more, Tuesday, November 24$/))

    const panel = screen.getByTestId('scheduler-day-slots')

    expect(within(panel).getAllByRole('listitem')).toHaveLength(4)

    await userEvent.click(
      within(panel).getByRole('button', {
        name: /^Class 12/,
      }),
    )

    expect(onSlotSelect).toHaveBeenCalledWith('Class 12')
  })

  it('counts a day by the zone it is read in', () => {
    renderScheduler(
      {
        slots: [slot('Night', '2026-11-25T01:00:00Z', '2026-11-25T02:00:00Z')],
      },
      {
        ...FORMAT,
        timeZone: 'America/Sao_Paulo',
      },
    )

    expect(
      screen.getByRole('list', {
        name: 'Tuesday, November 24',
      }),
    ).toHaveTextContent('Night, 22:00')
  })

  it('has no grid to walk when nothing can be picked', () => {
    renderScheduler()

    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Yoga/ })).toBeNull()
  })
})

describe('Scheduler — picking days', () => {
  it('reports one whole day on a click', async () => {
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
    })

    await userEvent.click(cellAt(17))

    expect(onRangeSelect).toHaveBeenCalledTimes(1)
    expect(onRangeSelect).toHaveBeenCalledWith({
      allDay: true,
      endsAt: new Date('2026-11-19T00:00:00Z'),
      startsAt: new Date('2026-11-18T00:00:00Z'),
    })
  })

  it('grows with Shift and reports the days on Enter', async () => {
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
    })

    screen
      .getByRole('gridcell', {
        name: 'Tuesday, November 24',
      })
      .focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}')

    expect(screen.getByTestId('scheduler-live')).toHaveTextContent(
      /November 24 – 26/,
    )

    await userEvent.keyboard('{Enter}')

    expect(onRangeSelect).toHaveBeenCalledWith({
      allDay: true,
      endsAt: new Date('2026-11-27T00:00:00Z'),
      startsAt: new Date('2026-11-24T00:00:00Z'),
    })
  })
})

describe('Scheduler — all day', () => {
  it('draws all-day slots in a strip above the hours, only when there are any', () => {
    const { rerender } = renderScheduler({
      view: 'week',
    })

    const strip = screen.getByTestId('scheduler-all-day')

    expect(within(strip).getAllByTestId('scheduler-slot')).toHaveLength(2)
    expect(
      within(strip).getByRole('list', {
        name: 'Thursday, November 26',
      }),
    ).toHaveTextContent('Holiday, All day')
    expect(screen.getAllByTestId('scheduler-slot')).toHaveLength(3)

    rerender(
      <FormatProvider format={FORMAT}>
        <Scheduler label="Agenda" slots={[YOGA]} />
      </FormatProvider>,
    )

    expect(screen.queryByTestId('scheduler-all-day')).not.toBeInTheDocument()
  })

  it('lays an all-day slot over its resource in the day view', () => {
    renderScheduler({
      resources: [
        {
          id: 'a',
          label: 'Room A',
        },
        {
          id: 'b',
          label: 'Room B',
        },
      ],
      slots: [
        slot('Cleaning', '2026-11-24T00:00:00Z', '2026-11-25T00:00:00Z', {
          allDay: true,
          resourceId: 'b',
        }),
      ],
      view: 'day',
    })

    expect(
      within(screen.getByTestId('scheduler-all-day')).getByRole('list', {
        name: 'Room B',
      }),
    ).toHaveTextContent('Cleaning')
  })
})

describe('Scheduler — moving a slot', () => {
  it('asks for another day in the month, keeping the time', () => {
    const onSlotMove = vi.fn()
    const onSlotSelect = vi.fn()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
      onSlotMove,
      onSlotSelect,
    })

    const yoga = slotButton(/^Yoga/)
    drag(yoga, cellAt(25))

    expect(onSlotMove).toHaveBeenCalledTimes(1)
    expect(onSlotMove).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-26T15:00:00Z'),
      slotId: 'Yoga',
      startsAt: new Date('2026-11-26T14:00:00Z'),
    })
    expect(onSlotSelect).not.toHaveBeenCalled()
    expect(onRangeSelect).not.toHaveBeenCalled()
    // Only a request: nothing moved on its own.
    expect(
      screen.getByRole('list', {
        name: 'Tuesday, November 24',
      }),
    ).toHaveTextContent('Yoga')
  })

  it('still opens the slot on a press that does not travel', async () => {
    const onSlotMove = vi.fn()
    const onSlotSelect = vi.fn()
    renderScheduler({
      onSlotMove,
      onSlotSelect,
    })

    await userEvent.click(slotButton(/^Yoga/))

    expect(onSlotSelect).toHaveBeenCalledWith('Yoga')
    expect(onSlotMove).not.toHaveBeenCalled()
  })

  it('drags to another day and time in the week, drawing where it lands', () => {
    const onSlotMove = vi.fn()
    renderScheduler({
      onSlotMove,
      view: 'week',
    })

    // Tuesday 14:00 is row 12 of a day that begins at 8; Wednesday 16:30 is 17.
    drag(slotButton(/^Yoga/), cellAt(3, 17), false)

    expect(screen.getByTestId('scheduler-ghost')).toHaveTextContent(
      /16:30–17:30/,
    )
    expect(screen.getByTestId('scheduler-live')).toHaveTextContent(
      /Moving Yoga to Wednesday, November 25, 16:30/,
    )

    fireEvent.pointerUp(document)

    expect(onSlotMove).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-25T17:30:00Z'),
      slotId: 'Yoga',
      startsAt: new Date('2026-11-25T16:30:00Z'),
    })
    expect(screen.queryByTestId('scheduler-ghost')).not.toBeInTheDocument()
  })

  it('crosses to another resource in the day view', () => {
    const onSlotMove = vi.fn()
    renderScheduler({
      onSlotMove,
      resources: [
        {
          id: 'a',
          label: 'Room A',
        },
        {
          id: 'b',
          label: 'Room B',
        },
      ],
      slots: [
        {
          ...YOGA,
          resourceId: 'a',
        },
      ],
      view: 'day',
    })

    drag(slotButton(/^Yoga/), cellAt(1, 12))

    expect(onSlotMove).toHaveBeenCalledWith({
      endsAt: YOGA.endsAt,
      resourceId: 'b',
      slotId: 'Yoga',
      startsAt: YOGA.startsAt,
    })
  })

  it('goes back on Escape and when the pointer is taken away', () => {
    const onSlotMove = vi.fn()
    renderScheduler({
      onSlotMove,
    })

    drag(slotButton(/^Yoga/), cellAt(25), false)
    fireEvent.keyDown(document.body, {
      key: 'Escape',
    })
    fireEvent.pointerUp(document)

    drag(slotButton(/^Yoga/), cellAt(25), false)
    fireEvent.pointerCancel(document)

    expect(onSlotMove).not.toHaveBeenCalled()
    expect(screen.getByTestId('scheduler-live')).toHaveTextContent(
      'Move canceled.',
    )
  })

  it('leaves a touch to the scroll and a pinned slot where it is', () => {
    const onSlotMove = vi.fn()
    renderScheduler({
      onSlotMove,
      onSlotSelect: vi.fn(),
      slots: [
        YOGA,
        {
          ...HOLIDAY,
          movable: false,
        },
      ],
    })

    fireEvent.pointerDown(slotButton(/^Yoga/), {
      button: 0,
      pointerType: 'touch',
    })
    fireEvent.pointerMove(document, {
      buttons: 1,
      clientX: 80,
      clientY: 80,
    })
    fireEvent.pointerEnter(cellAt(25))
    fireEvent.pointerUp(document)

    drag(slotButton(/^Holiday/), cellAt(20))

    expect(onSlotMove).not.toHaveBeenCalled()
    expect(slotButton(/^Holiday/)).not.toHaveAttribute('aria-keyshortcuts')
  })

  it('moves by keyboard, and focus follows the slot', async () => {
    const onMove = vi.fn()
    const onSlotSelect = vi.fn()
    render(
      <Accepting
        onMove={onMove}
        onSlotSelect={onSlotSelect}
        slots={[YOGA]}
        view="week"
      />,
    )

    slotButton(/^Yoga/).focus()
    await userEvent.keyboard('m{ArrowRight}{ArrowDown}{Enter}')

    expect(onMove).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-25T15:30:00Z'),
      slotId: 'Yoga',
      startsAt: new Date('2026-11-25T14:30:00Z'),
    })
    expect(onSlotSelect).not.toHaveBeenCalled()
    expect(slotButton(/^Yoga/)).toHaveFocus()
  })

  it('drops on Space without opening the slot', async () => {
    const onMove = vi.fn()
    const onSlotSelect = vi.fn()
    render(
      <Accepting
        onMove={onMove}
        onSlotSelect={onSlotSelect}
        slots={[YOGA]}
        view="month"
      />,
    )

    slotButton(/^Yoga/).focus()
    await userEvent.keyboard('m{ArrowDown}[Space]')

    expect(onMove).toHaveBeenCalledWith(
      expect.objectContaining({
        startsAt: new Date('2026-12-01T14:00:00Z'),
      }),
    )
    expect(onSlotSelect).not.toHaveBeenCalled()
  })

  it('does not take a slot past the hours drawn', async () => {
    const onMove = vi.fn()
    render(
      <Accepting
        hours={{
          from: 13,
          to: 16,
        }}
        onMove={onMove}
        slots={[YOGA]}
        view="week"
      />,
    )

    slotButton(/^Yoga/).focus()
    await userEvent.keyboard(`m${'{ArrowDown}'.repeat(6)}{Enter}`)

    expect(onMove).toHaveBeenCalledWith(
      expect.objectContaining({
        endsAt: new Date('2026-11-24T16:00:00Z'),
      }),
    )
  })

  it('moves an all-day slot by whole days in the week', async () => {
    const onMove = vi.fn()
    render(<Accepting onMove={onMove} slots={[HOLIDAY]} view="week" />)

    slotButton(/^Holiday/).focus()
    await userEvent.keyboard('m{ArrowLeft}{ArrowDown}{Enter}')

    expect(onMove).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-26T00:00:00Z'),
      slotId: 'Holiday',
      startsAt: new Date('2026-11-25T00:00:00Z'),
    })
  })
})

describe('Scheduler — the edges of a move', () => {
  const hours = (...starts: number[]) =>
    starts.map((hour) =>
      slot(
        `Class ${hour}`,
        `2026-11-24T${hour}:00:00Z`,
        `2026-11-24T${hour}:30:00Z`,
      ),
    )

  it('does not open the slot when a drag canceled by Escape is let go', () => {
    const onSlotSelect = vi.fn()
    renderScheduler({
      onSlotMove: vi.fn(),
      onSlotSelect,
    })

    const yoga = slotButton(/^Yoga/)
    drag(yoga, cellAt(25), false)
    fireEvent.keyDown(document.body, {
      key: 'Escape',
    })
    fireEvent.pointerUp(document)
    fireEvent.click(yoga)

    expect(onSlotSelect).not.toHaveBeenCalled()
  })

  it('takes focus to "more" when the slot lands behind it', async () => {
    render(
      <Accepting
        maxSlotsPerDay={2}
        onMove={vi.fn()}
        slots={[
          ...hours(10, 11),
          slot('Late', '2026-11-23T20:00:00Z', '2026-11-23T21:00:00Z'),
        ]}
        view="month"
      />,
    )

    slotButton(/^Late/).focus()
    await userEvent.keyboard('m{ArrowRight}{Enter}')

    expect(slotButton(/^\+1 more, Tuesday/)).toHaveFocus()
  })

  it('moves a slot out of the "more" popup', async () => {
    const onMove = vi.fn()
    render(
      <Accepting
        maxSlotsPerDay={1}
        onMove={onMove}
        slots={hours(10, 11)}
        view="month"
      />,
    )

    await userEvent.click(slotButton(/^\+1 more/))

    const panel = screen.getByRole('dialog', {
      name: 'Tuesday, November 24',
    })
    within(panel)
      .getByRole('button', {
        name: /^Class 11/,
      })
      .focus()
    await userEvent.keyboard('m{ArrowRight}{Enter}')

    expect(onMove).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-25T11:30:00Z'),
      slotId: 'Class 11',
      startsAt: new Date('2026-11-25T11:00:00Z'),
    })
    expect(slotButton(/^Class 11/)).toHaveFocus()
  })

  it('leaves the keys to a field that took the focus', async () => {
    const onSlotMove = vi.fn()
    renderScheduler({
      onSlotMove,
      rightSection: <input aria-label="Search" />,
    })

    slotButton(/^Yoga/).focus()
    await userEvent.keyboard('m{ArrowRight}')
    screen.getByLabelText('Search').focus()
    await userEvent.keyboard('a b')

    expect(screen.getByLabelText('Search')).toHaveValue('a b')
    expect(onSlotMove).not.toHaveBeenCalled()
  })

  it('does not lift a slot when no button is held', () => {
    renderScheduler({
      onSlotMove: vi.fn(),
    })

    fireEvent.pointerDown(slotButton(/^Yoga/), {
      button: 0,
    })
    fireEvent.pointerMove(document, {
      buttons: 0,
      clientX: 90,
    })

    expect(screen.getByTestId('scheduler-live')).toBeEmptyDOMElement()
  })

  it('closes the popup on a press outside without picking the day', async () => {
    const onRangeSelect = vi.fn()
    renderScheduler({
      maxSlotsPerDay: 1,
      onRangeSelect,
      slots: hours(10, 11),
    })

    await userEvent.click(slotButton(/^\+1 more/))
    await userEvent.click(cellAt(3))
    expect(onRangeSelect).not.toHaveBeenCalled()

    await userEvent.click(cellAt(3))
    expect(onRangeSelect).toHaveBeenCalledTimes(1)
  })

  it('names the real end of a slot that runs to midnight', () => {
    renderScheduler({
      slots: [slot('Trip', '2026-11-23T22:00:00Z', '2026-11-25T00:00:00Z')],
    })

    expect(screen.getByTestId('scheduler-slot')).toHaveTextContent(
      'Trip, Nov 23, 22:00 – Nov 25, 00:00',
    )
  })

  it('drops what was picked when Today is pressed', async () => {
    renderScheduler({
      onRangeSelect: vi.fn(),
    })

    cellAt(23).focus()
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}')
    expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(2)

    await userEvent.click(slotButton(/^Today$/))
    expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(0)
  })
})

describe('Scheduler — picking days in the month', () => {
  const selected = () => document.querySelectorAll('[aria-selected="true"]')

  it('reports the days dragged over, in either direction', () => {
    const onRangeSelect = vi.fn()
    renderScheduler({ onRangeSelect })

    for (const [from, to] of [
      [16, 18],
      [18, 16],
    ] as const) {
      fireEvent.pointerDown(cellAt(from), { button: 0 })
      fireEvent.pointerEnter(cellAt(17))
      fireEvent.pointerEnter(cellAt(to))
      expect(selected()).toHaveLength(3)
      fireEvent.pointerUp(document)

      expect(onRangeSelect).toHaveBeenLastCalledWith({
        allDay: true,
        endsAt: new Date('2026-11-20T00:00:00Z'),
        startsAt: new Date('2026-11-17T00:00:00Z'),
      })
      expect(selected()).toHaveLength(0)
    }
  })

  it('picks nothing when the pointer is taken away or is not the main button', () => {
    const onRangeSelect = vi.fn()
    renderScheduler({ onRangeSelect })

    fireEvent.pointerDown(cellAt(16), { button: 0 })
    fireEvent.pointerEnter(cellAt(18))
    fireEvent.pointerCancel(document)
    expect(selected()).toHaveLength(0)
    fireEvent.pointerUp(document)

    fireEvent.pointerDown(cellAt(16), { button: 2 })
    fireEvent.pointerUp(document)
    fireEvent.pointerCancel(document)

    expect(onRangeSelect).not.toHaveBeenCalled()
  })

  it.each([
    ['{ArrowUp}', 16],
    ['{ArrowDown}', 30],
    ['{ArrowLeft}', 22],
    ['{ArrowRight}', 24],
    ['{Home}', 21],
    ['{End}', 27],
    ['{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}', 2],
    ['a', 23],
  ])('walks the days with %s', async (keys, landed) => {
    renderScheduler({ onRangeSelect: vi.fn() })

    act(() => cellAt(23).focus())
    await userEvent.keyboard(keys)

    expect(cellAt(landed)).toHaveFocus()
    expect(cellAt(landed)).toHaveAttribute('tabindex', '0')
  })

  it('drops a growing range with Escape, or with a plain arrow', async () => {
    const onRangeSelect = vi.fn()
    renderScheduler({ onRangeSelect })

    act(() => cellAt(23).focus())
    await userEvent.keyboard('{Escape}{Shift>}{ArrowRight}{/Shift}')
    expect(selected()).toHaveLength(2)

    await userEvent.keyboard('{Escape}')
    expect(selected()).toHaveLength(0)

    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}{ArrowLeft}')
    expect(selected()).toHaveLength(0)
    expect(onRangeSelect).not.toHaveBeenCalled()
  })

  it('starts on the day asked for in a month without today', () => {
    renderScheduler({
      defaultDate: new Date('2026-09-10T12:00:00Z'),
      onRangeSelect: vi.fn(),
    })

    expect(
      screen.getByRole('gridcell', { name: 'Thursday, September 10' }),
    ).toHaveAttribute('tabindex', '0')
  })
})

describe('Scheduler — a move that ends early', () => {
  const live = () => screen.getByTestId('scheduler-live')

  it('names the resource in the month and keeps it on the move', () => {
    const onSlotMove = vi.fn()
    renderScheduler({
      onSlotMove,
      resources: [{ id: 'a', label: 'Room A' }],
      slots: [{ ...YOGA, resourceId: 'a' }],
    })

    const yoga = slotButton(/^Yoga, Room A/)
    drag(yoga, cellAt(25), false)
    expect(cellAt(25)).toHaveAttribute('data-target')
    fireEvent.pointerUp(document)

    expect(onSlotMove).toHaveBeenCalledWith(
      expect.objectContaining({ resourceId: 'a', slotId: 'Yoga' }),
    )
  })

  it('says only the days of an all-day slot, and stops at the edge of the month', async () => {
    renderScheduler({ onSlotMove: vi.fn() })

    act(() => slotButton(/^Holiday/).focus())
    await userEvent.keyboard('m{ArrowRight}')
    expect(live()).toHaveTextContent('Moving Holiday to Friday, November 27')

    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(live()).toHaveTextContent('Moving Holiday to Friday, December 4')
  })

  it('asks for nothing when the slot is let go where it was', async () => {
    const onSlotMove = vi.fn()
    renderScheduler({ onSlotMove })

    act(() => slotButton(/^Yoga/).focus())
    await userEvent.keyboard('m{Enter}')

    expect(live()).toHaveTextContent('Move canceled.')
    expect(onSlotMove).not.toHaveBeenCalled()
  })

  it('goes back on Tab, on a press, and when the button was let go unheard', async () => {
    const onSlotMove = vi.fn()
    renderScheduler({ onSlotMove })
    const ways = [
      () => fireEvent.keyDown(slotButton(/^Yoga/), { key: 'Tab' }),
      () => fireEvent.pointerDown(document.body),
      () => fireEvent.pointerCancel(document),
    ]

    for (const leave of ways) {
      act(() => slotButton(/^Yoga/).focus())
      await userEvent.keyboard('m{ArrowRight}')
      expect(live()).toHaveTextContent('Moving Yoga')
      leave()
      expect(live()).toHaveTextContent('Move canceled.')
    }

    drag(slotButton(/^Yoga/), cellAt(25), false)
    expect(live()).toHaveTextContent('Moving Yoga')
    fireEvent.pointerMove(document, { buttons: 0 })
    expect(live()).toHaveTextContent('Move canceled.')
    fireEvent.pointerUp(document)

    expect(onSlotMove).not.toHaveBeenCalled()
  })

  it('takes the slot on M alone, not on a shortcut with M', async () => {
    renderScheduler({ onSlotMove: vi.fn() })

    act(() => slotButton(/^Yoga/).focus())
    await userEvent.keyboard('{Control>}m{/Control}{Meta>}m{/Meta}')
    expect(live()).toBeEmptyDOMElement()

    await userEvent.keyboard('mx')
    expect(live()).toHaveTextContent('Moving Yoga')
  })

  it('ends with the slot, and with the month it was drawn in', async () => {
    const onSlotMove = vi.fn()
    const view = renderScheduler({ onSlotMove })
    const redraw = (props: Partial<SchedulerProps>) =>
      view.rerender(
        <FormatProvider format={FORMAT}>
          <Scheduler
            label="Agenda"
            onSlotMove={onSlotMove}
            slots={[YOGA, HOLIDAY]}
            view="month"
            {...props}
          />
        </FormatProvider>,
      )

    act(() => slotButton(/^Yoga/).focus())
    await userEvent.keyboard('m{ArrowRight}')
    expect(document.querySelectorAll('[data-target]')).toHaveLength(1)
    redraw({ slots: [HOLIDAY] })
    expect(document.querySelectorAll('[data-target]')).toHaveLength(0)

    act(() => slotButton(/^Holiday/).focus())
    await userEvent.keyboard('m{ArrowRight}')
    expect(document.querySelectorAll('[data-target]')).toHaveLength(1)
    redraw({ date: new Date('2026-12-10T12:00:00Z') })
    expect(document.querySelectorAll('[data-target]')).toHaveLength(0)
    await userEvent.keyboard('{Enter}')

    expect(onSlotMove).not.toHaveBeenCalled()
  })

  it('moves a long slot by the day it was taken by', () => {
    const onSlotMove = vi.fn()
    renderScheduler({ onSlotMove })
    const elementsFromPoint = document.elementsFromPoint
    const retreat = screen.getAllByRole('button', {
      name: /^Retreat/,
    })[0] as HTMLElement

    // Taken by Saturday 28, the second of its days, and let go on Friday 20.
    document.elementsFromPoint = () => [retreat, cellAt(27)]

    try {
      drag(retreat, cellAt(19))
    } finally {
      document.elementsFromPoint = elementsFromPoint
    }

    expect(onSlotMove).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-23T00:00:00Z'),
      slotId: 'Retreat',
      startsAt: new Date('2026-11-19T00:00:00Z'),
    })
  })

  it('lets go of a pen that would hold every event on the slot', () => {
    renderScheduler({ onSlotMove: vi.fn() })
    const releasePointerCapture = vi.fn()
    const yoga = slotButton(/^Yoga/)

    Object.assign(yoga, {
      hasPointerCapture: () => true,
      releasePointerCapture,
    })
    fireEvent.pointerDown(yoga, { button: 0, pointerType: 'pen' })

    expect(releasePointerCapture).toHaveBeenCalledOnce()
  })

  it('does not call the focus back once it went elsewhere', async () => {
    const view = renderScheduler({
      onSlotMove: vi.fn(),
      rightSection: <input aria-label="Search" />,
    })

    act(() => slotButton(/^Yoga/).focus())
    await userEvent.keyboard('m{ArrowRight}{Enter}')
    await act(async () => screen.getByLabelText('Search').focus())
    view.rerender(
      <FormatProvider format={FORMAT}>
        <Scheduler
          label="Agenda"
          onSlotMove={vi.fn()}
          rightSection={<input aria-label="Search" />}
          slots={[
            {
              ...YOGA,
              endsAt: new Date('2026-11-25T15:00:00Z'),
              startsAt: new Date('2026-11-25T14:00:00Z'),
            },
          ]}
          view="month"
        />
      </FormatProvider>,
    )

    expect(screen.getByLabelText('Search')).toHaveFocus()
  })
})
