import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FormatProvider } from '@/components/format-provider'
import type { FormatDefaults } from '@/components/format-provider/format-provider.types'

import { Scheduler } from './scheduler'
import type { SchedulerProps, SchedulerSlot } from './scheduler.types'

// Tuesday, 24 November 2026, 13:10 in UTC.
const NOW = new Date('2026-11-24T13:10:00Z')

const FORMAT: FormatDefaults = {
  locale: 'en-US',
  timeFormat: 'HH:mm',
  timeZone: 'UTC',
}

const SLOTS: SchedulerSlot[] = [
  {
    booked: 3,
    capacity: 8,
    endsAt: new Date('2026-11-24T15:00:00Z'),
    id: 'yoga',
    resourceId: 'studio-1',
    startsAt: new Date('2026-11-24T14:00:00Z'),
    title: 'Yoga',
    tone: 'accent',
  },
  {
    booked: 6,
    capacity: 6,
    endsAt: new Date('2026-11-25T10:00:00Z'),
    id: 'pilates',
    resourceId: 'studio-2',
    startsAt: new Date('2026-11-25T09:00:00Z'),
    title: 'Pilates',
  },
  {
    endsAt: new Date('2026-11-24T15:30:00Z'),
    id: 'meeting',
    resourceId: 'studio-2',
    startsAt: new Date('2026-11-24T14:30:00Z'),
    title: 'Staff meeting',
  },
]

const RESOURCES = [
  {
    id: 'studio-1',
    label: 'Studio 1',
  },
  {
    id: 'studio-2',
    label: 'Studio 2',
  },
]

function renderScheduler(
  overrides: Partial<SchedulerProps> = {},
  format: FormatDefaults = FORMAT,
) {
  return render(
    <FormatProvider format={format}>
      <Scheduler label="Class schedule" slots={SLOTS} {...overrides} />
    </FormatProvider>,
  )
}

function cell(name: string) {
  return screen.getByRole('gridcell', {
    name,
  })
}

beforeEach(() => {
  vi.useFakeTimers({
    toFake: ['Date'],
  })
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Scheduler — what it shows', () => {
  it('is a region named by its label, titled by the week it shows', () => {
    renderScheduler()

    expect(
      screen.getByRole('region', {
        name: 'Class schedule',
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      /Nov\s22\s.\s28,\s2026/,
    )
    expect(screen.getAllByTestId('scheduler-column')).toHaveLength(7)
  })

  it('lists the slots of each day under the day name', () => {
    renderScheduler()

    const tuesday = screen.getByRole('list', {
      name: 'Tuesday, November 24',
    })

    expect(within(tuesday).getAllByRole('listitem')).toHaveLength(2)
    expect(
      within(
        screen.getByRole('list', {
          name: 'Wednesday, November 25',
        }),
      ).getAllByRole('listitem'),
    ).toHaveLength(1)
  })

  it('names every slot by title, resource, time and capacity', () => {
    renderScheduler({
      onSlotSelect: vi.fn(),
      resources: RESOURCES,
    })

    expect(
      screen.getByRole('button', {
        name: 'Yoga, Studio 1, 14:00–15:00, 3 of 8',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Staff meeting, Studio 2, 14:30–15:30',
      }),
    ).toBeInTheDocument()
  })

  it('mutes a full slot and says it is full', () => {
    renderScheduler({
      onSlotSelect: vi.fn(),
    })

    const pilates = screen.getByRole('button', {
      name: 'Pilates, 09:00–10:00, 6 of 6, Full',
    })

    expect(pilates).toHaveAttribute('data-tone', 'muted')
    expect(pilates).toHaveAttribute('data-full', '')
    expect(
      screen.getByRole('button', {
        name: /^Yoga/,
      }),
    ).toHaveAttribute('data-tone', 'accent')
  })

  it('places slots in the zone of the FormatProvider', () => {
    renderScheduler(
      {
        onSlotSelect: vi.fn(),
      },
      {
        ...FORMAT,
        timeZone: 'America/Sao_Paulo',
      },
    )

    expect(
      screen.getByRole('button', {
        name: 'Yoga, 11:00–12:00, 3 of 8',
      }),
    ).toBeInTheDocument()
  })

  it('leaves out a slot outside the drawn hours', () => {
    renderScheduler({
      hours: {
        from: 12,
        to: 18,
      },
    })

    expect(
      screen.queryByRole('list', {
        name: 'Wednesday, November 25',
      }),
    ).not.toBeInTheDocument()
  })

  it('draws one column per resource in the day view', () => {
    renderScheduler({
      onSlotSelect: vi.fn(),
      resources: RESOURCES,
      view: 'day',
    })

    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      'Tuesday, November 24, 2026',
    )
    expect(
      within(
        screen.getByRole('list', {
          name: 'Studio 1',
        }),
      ).getByRole('button', {
        name: 'Yoga, 14:00–15:00, 3 of 8',
      }),
    ).toBeInTheDocument()
    expect(
      within(
        screen.getByRole('list', {
          name: 'Studio 2',
        }),
      ).getByRole('button', {
        name: 'Staff meeting, 14:30–15:30',
      }),
    ).toBeInTheDocument()
  })

  it('marks the current time on today only', async () => {
    const user = userEvent.setup()
    renderScheduler()

    const line = screen.getByTestId('scheduler-now-line')

    expect(line).toHaveAttribute('aria-hidden', 'true')
    expect(
      screen
        .getAllByTestId('scheduler-column')
        .filter((column) => column.contains(line)),
    ).toHaveLength(1)

    await user.click(
      screen.getByRole('button', {
        name: 'Next week',
      }),
    )

    expect(screen.queryByTestId('scheduler-now-line')).not.toBeInTheDocument()
  })

  it('publishes the view on the root', () => {
    renderScheduler({
      view: 'day',
    })

    expect(screen.getByTestId('scheduler')).toHaveAttribute('data-view', 'day')
  })
})

describe('Scheduler — navigation', () => {
  it('moves a week on its own when uncontrolled, and reports it', async () => {
    const user = userEvent.setup()
    const onDateChange = vi.fn()
    renderScheduler({
      onDateChange,
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Next week',
      }),
    )

    expect(onDateChange).toHaveBeenCalledWith(new Date('2026-12-01T13:10:00Z'))
    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      /Nov\s29\s.\sDec\s5,\s2026/,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Today',
      }),
    )

    expect(onDateChange).toHaveBeenLastCalledWith(NOW)
    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      /Nov\s22\s.\s28,\s2026/,
    )
  })

  it('puts the given icon before the Today words', () => {
    render(
      <Scheduler
        label="Classes"
        slots={SLOTS}
        todayIcon={<svg data-testid="icon" />}
      />,
    )

    expect(screen.getByRole('button', { name: 'Today' })).toContainElement(
      screen.getByTestId('icon'),
    )
  })

  it('moves a day in the day view', async () => {
    const user = userEvent.setup()
    const onDateChange = vi.fn()
    renderScheduler({
      onDateChange,
      view: 'day',
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Previous day',
      }),
    )

    expect(onDateChange).toHaveBeenCalledWith(new Date('2026-11-23T13:10:00Z'))
    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      'Monday, November 23, 2026',
    )
  })

  it('stays on the controlled date until the parent moves it', async () => {
    const user = userEvent.setup()
    const onDateChange = vi.fn()
    renderScheduler({
      date: NOW,
      onDateChange,
    })

    await user.click(
      screen.getByRole('button', {
        name: 'Next week',
      }),
    )

    expect(onDateChange).toHaveBeenCalledWith(new Date('2026-12-01T13:10:00Z'))
    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      /Nov\s22\s.\s28,\s2026/,
    )
  })

  it('follows the parent when it does move', async () => {
    const user = userEvent.setup()

    function Controlled() {
      const [date, setDate] = useState(NOW)

      return (
        <FormatProvider format={FORMAT}>
          <Scheduler
            date={date}
            label="Class schedule"
            onDateChange={setDate}
            slots={SLOTS}
          />
        </FormatProvider>
      )
    }

    render(<Controlled />)

    await user.click(
      screen.getByRole('button', {
        name: 'Previous week',
      }),
    )

    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      /Nov\s15\s.\s21,\s2026/,
    )
  })

  it('starts the week on weekStartsOn', () => {
    renderScheduler({
      weekStartsOn: 1,
    })

    expect(screen.getByTestId('scheduler-title')).toHaveTextContent(
      /Nov\s23\s.\s29,\s2026/,
    )
  })
})

describe('Scheduler — selecting a slot', () => {
  it('reports the slot clicked', async () => {
    const user = userEvent.setup()
    const onSlotSelect = vi.fn()
    renderScheduler({
      onSlotSelect,
    })

    await user.click(
      screen.getByRole('button', {
        name: /^Yoga/,
      }),
    )

    expect(onSlotSelect).toHaveBeenCalledWith('yoga')
  })

  it('reports the slot chosen with Enter', async () => {
    const user = userEvent.setup()
    const onSlotSelect = vi.fn()
    renderScheduler({
      onSlotSelect,
    })

    screen
      .getByRole('button', {
        name: /^Staff meeting/,
      })
      .focus()
    await user.keyboard('{Enter}')

    expect(onSlotSelect).toHaveBeenCalledWith('meeting')
  })

  it('draws slots as plain items without onSlotSelect', () => {
    renderScheduler()

    expect(
      screen.queryByRole('button', {
        name: /^Yoga/,
      }),
    ).not.toBeInTheDocument()
    expect(
      within(
        screen.getByRole('list', {
          name: 'Tuesday, November 24',
        }),
      ).getByText('Yoga, 14:00–15:00, 3 of 8'),
    ).toBeInTheDocument()
  })
})

describe('Scheduler — picking free time', () => {
  it('has no grid without onRangeSelect', () => {
    renderScheduler()

    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('is a grid titled by the range and described by its instructions', () => {
    renderScheduler({
      onRangeSelect: vi.fn(),
    })

    const grid = screen.getByRole('grid', {
      name: /Nov\s22\s.\s28,\s2026/,
    })

    expect(grid).toHaveAccessibleDescription(/Drag across free time/)
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toContain('Tuesday, November 24TueNov 24'.replace('Nov ', ''))
  })

  it('reports the range dragged down a column, snapped to cells', async () => {
    const user = userEvent.setup()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
    })

    await user.pointer([
      {
        keys: '[MouseLeft>]',
        target: cell('Thursday, November 26, 10:00'),
      },
      {
        target: cell('Thursday, November 26, 10:30'),
      },
      {
        target: cell('Thursday, November 26, 11:00'),
      },
      {
        keys: '[/MouseLeft]',
        target: cell('Thursday, November 26, 11:00'),
      },
    ])

    expect(onRangeSelect).toHaveBeenCalledTimes(1)
    expect(onRangeSelect).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-26T11:30:00Z'),
      startsAt: new Date('2026-11-26T10:00:00Z'),
    })
  })

  it('keeps a drag in the column it began in', async () => {
    const user = userEvent.setup()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
    })

    await user.pointer([
      {
        keys: '[MouseLeft>]',
        target: cell('Thursday, November 26, 10:00'),
      },
      {
        target: cell('Friday, November 27, 12:00'),
      },
      {
        keys: '[/MouseLeft]',
        target: cell('Friday, November 27, 12:00'),
      },
    ])

    expect(onRangeSelect).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-26T10:30:00Z'),
      startsAt: new Date('2026-11-26T10:00:00Z'),
    })
  })

  it('reports one cell for a click, at the snap given', async () => {
    const user = userEvent.setup()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
      snapMinutes: 15,
    })

    await user.click(cell('Monday, November 23, 09:45'))

    expect(onRangeSelect).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-23T10:00:00Z'),
      startsAt: new Date('2026-11-23T09:45:00Z'),
    })
  })

  it('reports the resource of the column in the day view', async () => {
    const user = userEvent.setup()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
      resources: RESOURCES,
      view: 'day',
    })

    await user.click(cell('Studio 2, 16:00'))

    expect(onRangeSelect).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-24T16:30:00Z'),
      resourceId: 'studio-2',
      startsAt: new Date('2026-11-24T16:00:00Z'),
    })
  })

  it('is one tab stop, walked with the arrow keys', async () => {
    const user = userEvent.setup()
    renderScheduler({
      onRangeSelect: vi.fn(),
      onSlotSelect: vi.fn(),
    })

    await user.tab()
    await user.tab()
    await user.tab()
    await user.tab()

    expect(cell('Tuesday, November 24, 08:00')).toHaveFocus()

    await user.keyboard('{ArrowDown}{ArrowRight}')

    expect(cell('Wednesday, November 25, 08:30')).toHaveFocus()

    await user.keyboard('{End}')

    expect(cell('Wednesday, November 25, 19:30')).toHaveFocus()

    await user.tab()

    expect(
      screen.getByRole('button', {
        name: /^Yoga/,
      }),
    ).toHaveFocus()
  })

  it('grows a range with Shift and reports it with Enter', async () => {
    const user = userEvent.setup()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
    })

    cell('Tuesday, November 24, 08:00').focus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    await user.keyboard('{Shift>}{ArrowDown}{ArrowDown}{/Shift}')

    expect(cell('Tuesday, November 24, 09:00')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(cell('Tuesday, November 24, 10:00')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByTestId('scheduler-live')).toHaveTextContent(
      'Selecting Tuesday, November 24, 09:00–10:30.',
    )

    await user.keyboard('{Enter}')

    expect(onRangeSelect).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-24T10:30:00Z'),
      startsAt: new Date('2026-11-24T09:00:00Z'),
    })
    expect(cell('Tuesday, November 24, 09:00')).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  it('drops a growing range with Escape', async () => {
    const user = userEvent.setup()
    const onRangeSelect = vi.fn()
    renderScheduler({
      onRangeSelect,
    })

    cell('Tuesday, November 24, 12:00').focus()
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}{Escape}')

    expect(cell('Tuesday, November 24, 12:00')).toHaveAttribute(
      'aria-selected',
      'false',
    )
    expect(onRangeSelect).not.toHaveBeenCalled()

    await user.keyboard(' ')

    expect(onRangeSelect).toHaveBeenCalledWith({
      endsAt: new Date('2026-11-24T13:00:00Z'),
      startsAt: new Date('2026-11-24T12:30:00Z'),
    })
  })
})
