import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { NotificationAlertCard } from './notification-alert-card'

const NOW = new Date()
const THREE_DAYS_AGO = new Date(NOW.getTime() - 3 * 24 * 60 * 60 * 1000)

describe('NotificationAlertCard', () => {
  it('says what is waiting, where from, since when, and what it means', () => {
    render(
      <NotificationAlertCard
        action={{ label: 'See gear', onClick: vi.fn() }}
        at={THREE_DAYS_AGO}
        description="Renew the coverage or take the gear out."
        source="Storage"
        title="Stored gear without coverage"
      />,
    )

    expect(
      screen.getByRole('heading', { name: 'Stored gear without coverage' }),
    ).toBeTruthy()
    expect(screen.getByText(/^Storage · /)).toBeTruthy()
    expect(
      screen.getByText('Renew the coverage or take the gear out.'),
    ).toBeTruthy()
  })

  it('runs the action', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()

    render(
      <NotificationAlertCard
        action={{ label: 'See gear', onClick }}
        description="d"
        title="t"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'See gear' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('makes the action a link when it has an address', () => {
    render(
      <NotificationAlertCard
        action={{ href: '/custody?tab=equipment', label: 'See gear' }}
        description="d"
        title="t"
      />,
    )

    expect(
      screen.getByRole('link', { name: 'See gear' }).getAttribute('href'),
    ).toBe('/custody?tab=equipment')
  })

  it('closes from the corner, and shows no close without onClose', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const view = render(
      <NotificationAlertCard
        action={{ label: 'See gear', onClick: vi.fn() }}
        description="d"
        onClose={onClose}
        title="t"
      />,
    )
    const closes = screen.getAllByRole('button', { name: 'Close' })

    expect(closes).toHaveLength(1)
    await user.click(closes[0] as HTMLElement)
    expect(onClose).toHaveBeenCalledOnce()

    view.rerender(
      <NotificationAlertCard
        action={{ label: 'See gear', onClick: vi.fn() }}
        description="d"
        title="t"
      />,
    )

    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull()
  })

  it('tints the tile by level', () => {
    render(
      <NotificationAlertCard
        action={{ label: 'Pay', onClick: vi.fn() }}
        description="d"
        level="critical"
        title="t"
      />,
    )

    expect(
      screen.getByTestId('notification-alert-card').getAttribute('data-level'),
    ).toBe('critical')
  })
})

describe('NotificationAlertCard over time', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps "how long ago" true while it stays on screen', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 10, 12, 0, 0))
    render(
      <NotificationAlertCard
        action={{ label: 'Pay', onClick: vi.fn() }}
        at={new Date(2026, 0, 10, 11, 58, 0)}
        description="d"
        source="Billing"
        title="t"
      />,
    )

    const before = screen.getByText(/^Billing · /).textContent

    act(() => {
      vi.advanceTimersByTime(10 * 60_000)
    })

    expect(before).toContain('2')
    expect(screen.getByText(/^Billing · /).textContent).toContain('12')
  })

  it.each(['critical', 'info', 'warning'] as const)(
    'draws a mark for %s, or the one it was given',
    (level) => {
      const properties = {
        action: { label: 'Pay', onClick: vi.fn() },
        description: 'd',
        level,
        title: 't',
      }
      const { rerender } = render(<NotificationAlertCard {...properties} />)
      const card = screen.getByTestId('notification-alert-card')

      expect(card.querySelectorAll('svg')).toHaveLength(1)

      rerender(
        <NotificationAlertCard {...properties} icon={<b>custom mark</b>} />,
      )
      expect(card.querySelector('svg')).toBeNull()
      expect(card).toHaveTextContent('custom mark')
    },
  )
})
