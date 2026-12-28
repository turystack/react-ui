import { act, fireEvent, render, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { FormatProvider } from '@/components/format-provider'

import { DateText } from './date-text'

const NOW = new Date('2026-12-02T15:00:00.000Z')
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

function Locale({ children, locale }: PropsWithChildren<{ locale: string }>) {
  return (
    <FormatProvider
      format={{
        locale,
        timeZone: 'America/Sao_Paulo',
      }}
    >
      {children}
    </FormatProvider>
  )
}

function readAt(locale: string, offset: number): string {
  const { unmount } = render(
    <Locale locale={locale}>
      <DateText value={NOW.getTime() + offset} variant="timestamp" />
    </Locale>,
  )
  const text = screen.getByTestId('date-text').textContent ?? ''

  unmount()

  return text
}

describe('DateText timestamp', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    ['under a minute', -40_000, 'now', 'agora', 'ahora'],
    [
      'minutes, rounded down',
      -(5 * MINUTE + 50_000),
      '5 minutes ago',
      'há 5 minutos',
      'hace 5 minutos',
    ],
    [
      'hours, rounded down',
      -(3 * HOUR + 59 * MINUTE),
      '3 hours ago',
      'há 3 horas',
      'hace 3 horas',
    ],
    ['the day before', -(26 * HOUR), 'yesterday', 'ontem', 'ayer'],
    [
      'days, under a week',
      -(3 * DAY),
      '3 days ago',
      'há 3 dias',
      'hace 3 días',
    ],
    ['a week or more: the date', -(12 * DAY), 'Nov 20', '20 de nov.', '20 nov'],
    [
      'another year: the date with its year',
      -(400 * DAY),
      'Oct 28, 2025',
      '28 de out. de 2025',
      '28 oct 2025',
    ],
    [
      'the future, in hours',
      3 * HOUR + 10 * MINUTE,
      'in 3 hours',
      'em 3 horas',
      'dentro de 3 horas',
    ],
    ['the future, the next day', 25 * HOUR, 'tomorrow', 'amanhã', 'mañana'],
    ['the future, past a week', 9 * DAY, 'Dec 11', '11 de dez.', '11 dic'],
  ])('reads %s', (_band, offset, english, portuguese, spanish) => {
    vi.useFakeTimers({
      now: NOW,
    })

    const readings = [
      readAt('en-US', offset),
      readAt('pt-BR', offset),
      readAt('es', offset),
    ]

    expect(readings).toEqual([english, portuguese, spanish])
  })

  it('keeps the instant machine-readable and publishes its variant', () => {
    vi.useFakeTimers({
      now: NOW,
    })

    render(<DateText value={NOW.getTime() - 5 * MINUTE} variant="timestamp" />)

    const time = screen.getByTestId('date-text')

    expect(time.tagName).toBe('TIME')
    expect(time).toHaveAttribute(
      'datetime',
      new Date(NOW.getTime() - 5 * MINUTE).toISOString(),
    )
    expect(
      document.querySelector('.formatter-text[data-variant="timestamp"]'),
    ).not.toBeNull()
  })

  it('keeps up with the clock once a minute', () => {
    vi.useFakeTimers({
      now: NOW,
    })

    render(<DateText value={NOW.getTime() - 5 * MINUTE} variant="timestamp" />)

    act(() => {
      vi.advanceTimersByTime(MINUTE)
    })

    expect(screen.getByTestId('date-text')).toHaveTextContent('6 minutes ago')
  })

  it('stays put with live off', () => {
    vi.useFakeTimers({
      now: NOW,
    })

    render(
      <DateText
        live={false}
        value={NOW.getTime() - 5 * MINUTE}
        variant="timestamp"
      />,
    )

    act(() => {
      vi.advanceTimersByTime(MINUTE)
    })

    expect(screen.getByTestId('date-text')).toHaveTextContent('5 minutes ago')
  })

  it('opens the exact date and time, in the reader zone, on focus', async () => {
    render(
      <Locale locale="pt-BR">
        <DateText value="2026-11-20T15:04:00.000Z" variant="timestamp" />
      </Locale>,
    )

    const time = screen.getByTestId('date-text')

    expect(time).toHaveAttribute('tabindex', '0')

    act(() => {
      time.focus()
    })
    fireEvent.focus(time)

    const tooltip = await screen.findByRole('tooltip')

    expect(tooltip).toHaveTextContent(
      'sexta-feira, 20 de novembro de 2026 às 12:04 BRT',
    )
  })

  it('renders the fallback, with no tooltip and no focus, for no value', () => {
    render(<DateText value={null} variant="timestamp" />)

    const time = screen.getByTestId('date-text')

    expect(time).toHaveTextContent('—')
    expect(time).not.toHaveAttribute('tabindex')
  })
})
