import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { FormatProvider } from '@/components/format-provider'
import { MoneyText } from '@/components/money-text'
import { NumberText } from '@/components/number-text'

import { Stat } from './stat'

describe('Stat', () => {
  it('shows the label and whatever rendered the figure', () => {
    render(<Stat label="Revenue" value={<MoneyText value={128000} />} />)

    expect(screen.getByTestId('stat-label')).toHaveTextContent('Revenue')
    expect(screen.getByTestId('stat-value')).toHaveTextContent('$1,280.00')
  })

  it('puts the trend beside the figure, already coloured by its own formatter', () => {
    render(
      <Stat
        label="Occupancy"
        trend={
          <NumberText
            colored
            signDisplay="always"
            value={0.12}
            variant="percent"
          />
        }
        value={<NumberText value={0.87} variant="percent" />}
      />,
    )

    expect(screen.getByTestId('stat-trend')).toHaveTextContent('+12%')
    expect(
      screen.getByTestId('stat-trend').querySelector('.formatter-text-value')
        ?.className,
    ).toContain('text-success')
  })

  it('holds the shape while the number is on its way', () => {
    render(
      <Stat hint="Last 30 days" label="Revenue" loading value="—" trend="+1" />,
    )

    expect(screen.getByTestId('skeleton')).toBeInTheDocument()
    expect(screen.queryByTestId('stat-trend')).not.toBeInTheDocument()
    expect(screen.queryByTestId('stat-hint')).not.toBeInTheDocument()
  })

  it.each([
    ['md', 'h-4', 'w-16'],
    ['lg', 'h-6', 'w-32'],
    ['xl', 'h-10', 'w-32'],
  ] as const)('sizes the placeholder to a %s figure', (size, height, width) => {
    render(<Stat label="Revenue" loading size={size} value="—" />)

    expect(screen.getByTestId('skeleton')).toHaveClass(height, width)
  })

  it('writes the small print when there is any', () => {
    render(<Stat hint="Last 30 days" label="Revenue" value="R$ 1.280,00" />)

    expect(screen.getByTestId('stat-hint')).toHaveTextContent('Last 30 days')
  })

  it('keeps the trend on the figure line by default, free to wrap under it', () => {
    render(<Stat label="Revenue" trend="+12%" value="R$ 1.280.000,00" />)

    const figure = screen.getByTestId('stat-value')
    const trend = screen.getByTestId('stat-trend')

    expect(figure).toContainElement(trend)
    expect(trend).toHaveAttribute('data-placement', 'inline')
    // A long value in a narrow tile sends the delta to the next line instead
    // of running it past the edge.
    expect(figure.className).toContain('flex-wrap')
    expect(figure.className).toContain('min-w-0')
  })

  it('puts the trend on its own line under the figure when asked', () => {
    render(
      <Stat
        hint="Last 30 days"
        label="Revenue"
        trend="+12%"
        trendPlacement="below"
        value="R$ 1.280.000,00"
      />,
    )

    const figure = screen.getByTestId('stat-value')
    const trend = screen.getByTestId('stat-trend')

    expect(figure).not.toContainElement(trend)
    expect(trend).toHaveAttribute('data-placement', 'below')
    // Label, figure, trend, hint — the reading order the tile paints.
    expect(
      Array.from(screen.getByTestId('stat').children).map((node) =>
        node.getAttribute('data-testid'),
      ),
    ).toEqual(['stat-header', 'stat-body'])
    expect(screen.getByTestId('stat-header').firstElementChild).toBe(
      screen.getByTestId('stat-label'),
    )
    expect(
      Array.from(screen.getByTestId('stat-main').children).map((node) =>
        node.getAttribute('data-testid'),
      ),
    ).toEqual(['stat-value', 'stat-trend', 'stat-hint'])
  })

  it('renders no trend below while loading', () => {
    render(
      <Stat
        label="Revenue"
        loading
        trend="+12%"
        trendPlacement="below"
        value="—"
      />,
    )

    expect(screen.queryByTestId('stat-trend')).not.toBeInTheDocument()
  })

  it('shrinks with its cell instead of forcing the track wider', () => {
    render(<Stat label="Revenue" value="R$ 1.280,00" />)

    expect(screen.getByTestId('stat').className).toContain('min-w-0')
  })

  it('publishes its resolved axes, defaults included', () => {
    render(<Stat label="Revenue" value="R$ 1.280,00" />)

    const root = screen.getByTestId('stat')

    expect(root).toHaveAttribute('data-align', 'start')
    expect(root).toHaveAttribute('data-size', 'md')
    expect(root).toHaveAttribute('data-tone', 'default')
  })

  it('sets its figures in tabular digits', () => {
    render(<Stat delta={0.12} label="Revenue" value="R$ 1.280,00" />)

    expect(screen.getByTestId('stat-value').className).toContain('tabular-nums')
    expect(screen.getByTestId('stat-delta').className).toContain('tabular-nums')
  })
})

describe('Stat delta', () => {
  it('writes a rise as a signed percent, pointing up and coloured as good news', () => {
    render(<Stat delta={0.12} label="Revenue" value="R$ 1.280,00" />)

    const delta = screen.getByTestId('stat-delta')

    expect(delta).toHaveTextContent('+12%')
    expect(delta).toHaveAttribute('data-direction', 'up')
    expect(delta).toHaveAttribute('data-favorability', 'favorable')
    expect(delta.className).toContain('text-success')
    expect(delta.querySelector('[data-testid="icon-arrow-up"]')).not.toBeNull()
  })

  it('points a fall down and colours it as bad news', () => {
    render(<Stat delta={-0.045} label="Occupancy" value="87%" />)

    const delta = screen.getByTestId('stat-delta')

    expect(delta).toHaveTextContent('-4.5%')
    expect(delta).toHaveAttribute('data-direction', 'down')
    expect(delta).toHaveAttribute('data-favorability', 'unfavorable')
    expect(delta.className).toContain('text-destructive')
    expect(
      delta.querySelector('[data-testid="icon-arrow-down"]'),
    ).not.toBeNull()
  })

  it('flips the colour, never the arrow, when going up is bad', () => {
    render(
      <Stat
        delta={0.08}
        deltaGoodWhenUp={false}
        label="Costs"
        value="R$ 9.400,00"
      />,
    )

    const delta = screen.getByTestId('stat-delta')

    expect(delta).toHaveAttribute('data-direction', 'up')
    expect(delta).toHaveAttribute('data-favorability', 'unfavorable')
    expect(delta.className).toContain('text-destructive')
    expect(delta.querySelector('[data-testid="icon-arrow-up"]')).not.toBeNull()
  })

  it.each([0.0004, -0.0004])(
    'points flat when %s rounds to the "0%" it shows',
    (value) => {
      render(<Stat delta={value} label="Revenue" value="R$ 1.280,00" />)

      const delta = screen.getByTestId('stat-delta')

      expect(delta).toHaveTextContent(/^Unchanged\s*0%$/)
      expect(delta).toHaveAttribute('data-direction', 'flat')
      expect(delta).toHaveAttribute('data-favorability', 'neutral')
      expect(delta.querySelector('[data-testid="icon-minus"]')).not.toBeNull()
    },
  )

  it('follows the rounded figure just past zero', () => {
    render(<Stat delta={-0.0006} label="Revenue" value="R$ 1.280,00" />)

    const delta = screen.getByTestId('stat-delta')

    expect(delta).toHaveTextContent('-0.1%')
    expect(delta).toHaveAttribute('data-direction', 'down')
  })

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'draws no change for a delta of %s',
    (value) => {
      render(<Stat delta={value} label="Revenue" value="R$ 1.280,00" />)

      expect(screen.queryByTestId('stat-delta')).not.toBeInTheDocument()
      expect(screen.queryByTestId('stat-trend')).not.toBeInTheDocument()
    },
  )

  it('treats no change as neutral, with a flat mark', () => {
    render(<Stat delta={0} label="Revenue" value="R$ 1.280,00" />)

    const delta = screen.getByTestId('stat-delta')

    expect(delta).toHaveTextContent('0%')
    expect(delta).toHaveAttribute('data-direction', 'flat')
    expect(delta).toHaveAttribute('data-favorability', 'neutral')
    expect(delta.className).toContain('text-muted-foreground')
    expect(delta.querySelector('[data-testid="icon-minus"]')).not.toBeNull()
  })

  it('says the direction in words, so a format without a sign still reads', () => {
    render(
      <Stat
        delta={-3}
        deltaFormat={(change) => `${Math.abs(change)} pts`}
        label="NPS"
        value="72"
      />,
    )

    const delta = screen.getByTestId('stat-delta')

    expect(delta).toHaveTextContent('Down 3 pts')
    expect(screen.getByText('Down').className).toContain('sr-only')
  })

  it('formats in the locale of the FormatProvider by default', () => {
    render(
      <FormatProvider format={{ locale: 'pt-BR' }}>
        <Stat delta={0.125} label="Receita" value="R$ 1.280,00" />
      </FormatProvider>,
    )

    expect(screen.getByTestId('stat-delta')).toHaveTextContent('+12,5%')
  })

  it('sits where the trend would, inline or below', () => {
    render(
      <Stat
        delta={0.12}
        label="Revenue"
        trendPlacement="below"
        value="R$ 1.280,00"
      />,
    )

    const trend = screen.getByTestId('stat-trend')

    expect(trend).toHaveAttribute('data-placement', 'below')
    expect(trend).toContainElement(screen.getByTestId('stat-delta'))
    expect(screen.getByTestId('stat-value')).not.toContainElement(trend)
  })

  it('waits for the number while loading', () => {
    render(<Stat delta={0.12} label="Revenue" loading value="—" />)

    expect(screen.queryByTestId('stat-delta')).not.toBeInTheDocument()
  })

  it('refuses a delta and a trend together', () => {
    // @ts-expect-error — `delta` and `trend` are two ways to show one change
    render(<Stat delta={0.12} label="Revenue" trend="+12%" value="R$ 1" />)

    // @ts-expect-error — `deltaGoodWhenUp` means nothing without a `delta`
    render(<Stat deltaGoodWhenUp={false} label="Costs" value="R$ 1" />)

    expect(screen.getAllByTestId('stat')).toHaveLength(2)
  })
})

describe('Stat tone and size', () => {
  it('colours the hint by its tone and leaves the figure alone', () => {
    render(
      <Stat
        hint="3 past due"
        label="Overdue"
        tone="danger"
        value="R$ 4.200,00"
      />,
    )

    expect(screen.getByTestId('stat')).toHaveAttribute('data-tone', 'danger')
    expect(screen.getByTestId('stat-hint').className).toContain(
      'text-destructive',
    )
    expect(screen.getByTestId('stat-value').className).not.toContain(
      'text-destructive',
    )
  })

  it.each([
    ['default', 'text-muted-foreground'],
    ['positive', 'text-success'],
    ['warning', 'text-warning'],
    ['danger', 'text-destructive'],
  ] as const)('paints a %s hint with %s', (tone, colour) => {
    render(<Stat hint="note" label="Revenue" tone={tone} value="1" />)

    expect(screen.getByTestId('stat-hint').className).toContain(colour)
  })

  it.each([
    ['md', 'text-2xl'],
    ['lg', 'text-3xl'],
    ['xl', 'text-4xl'],
  ] as const)('sets a %s figure at %s', (size, utility) => {
    render(<Stat label="Revenue" size={size} value="1" />)

    expect(screen.getByTestId('stat')).toHaveAttribute('data-size', size)
    expect(screen.getByTestId('stat-value').className).toContain(utility)
  })
})

describe('Stat slots', () => {
  it('puts the action in the corner beside the label', () => {
    render(
      <Stat
        action={<button type="button">More</button>}
        label="Revenue"
        value="1"
      />,
    )

    const header = screen.getByTestId('stat-header')

    expect(header.lastElementChild).toBe(screen.getByTestId('stat-action'))
    expect(
      within(screen.getByTestId('stat-action')).getByRole('button', {
        name: 'More',
      }),
    ).toBeEnabled()
  })

  it('puts the chart on the right of the figure', () => {
    render(
      <Stat
        chart={<svg data-testid="sparkline" />}
        label="Revenue"
        value="1"
      />,
    )

    const body = screen.getByTestId('stat-body')

    expect(body.firstElementChild).toBe(screen.getByTestId('stat-main'))
    expect(body.lastElementChild).toBe(screen.getByTestId('stat-chart'))
    expect(screen.getByTestId('stat-chart')).toContainElement(
      screen.getByTestId('sparkline'),
    )
  })

  it('closes with a bordered footer', () => {
    render(
      <Stat
        footer={<button type="button">View details</button>}
        label="Revenue"
        value="1"
      />,
    )

    const footer = screen.getByTestId('stat-footer')

    expect(screen.getByTestId('stat').lastElementChild).toBe(footer)
    expect(footer.className).toContain('border-t')
    expect(footer).toHaveTextContent('View details')
  })

  it('keeps the label, action and footer while loading, and holds the chart back', () => {
    render(
      <Stat
        action={<button type="button">More</button>}
        chart={<svg data-testid="sparkline" />}
        footer="View details"
        label="Revenue"
        loading
        value="—"
      />,
    )

    expect(screen.getByTestId('stat-action')).toBeInTheDocument()
    expect(screen.getByTestId('stat-footer')).toBeInTheDocument()
    expect(screen.queryByTestId('stat-chart')).not.toBeInTheDocument()
  })

  it('renders none of the three when not given', () => {
    render(<Stat label="Revenue" value="1" />)

    expect(screen.queryByTestId('stat-action')).not.toBeInTheDocument()
    expect(screen.queryByTestId('stat-chart')).not.toBeInTheDocument()
    expect(screen.queryByTestId('stat-footer')).not.toBeInTheDocument()
  })
})
