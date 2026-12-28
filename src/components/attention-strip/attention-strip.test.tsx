import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { AttentionStrip } from './attention-strip'
import type { AttentionStripItem } from './attention-strip.types'

const ITEMS: AttentionStripItem[] = [
  {
    action: <button type="button">Review</button>,
    id: 'unpaid',
    label: 'orders awaiting payment',
    value: 3,
  },
  {
    id: 'stock',
    label: 'products out of stock',
    tone: 'danger',
    value: 2,
  },
]

const LABELS = {
  attentionStrip: {
    title: 'Waiting on you',
  },
}

describe('AttentionStrip', () => {
  it('renders nothing when there is nothing pending', () => {
    const { container } = render(<AttentionStrip items={[]} />)

    expect(container).toBeEmptyDOMElement()
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })

  it('is a region named by the default title, one item per fact', () => {
    render(<AttentionStrip items={ITEMS} />)

    const region = screen.getByRole('region', { name: 'Needs your attention' })
    const items = within(region).getAllByRole('listitem')

    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('3orders awaiting payment')
    expect(items[1]).toHaveTextContent('2products out of stock')
  })

  it('takes its own title, and falls back to the label when blank', () => {
    const { rerender } = render(
      <AttentionStrip items={ITEMS} title="Precisa de você" />,
    )

    expect(
      screen.getByRole('region', { name: 'Precisa de você' }),
    ).toBeInTheDocument()

    rerender(<AttentionStrip items={ITEMS} title="  " />)

    expect(
      screen.getByRole('region', { name: 'Needs your attention' }),
    ).toBeInTheDocument()
  })

  it('reads the default title from the labels', () => {
    render(
      <TuryMessagesProvider messages={LABELS}>
        <AttentionStrip items={ITEMS} />
      </TuryMessagesProvider>,
    )

    expect(screen.getByRole('region', { name: 'Waiting on you' })).toBeVisible()
  })

  it('publishes each tone, warning when none is given', () => {
    render(<AttentionStrip items={ITEMS} />)

    const [unpaid, stock] = screen.getAllByTestId('attention-strip-item')

    expect(unpaid).toHaveAttribute('data-tone', 'warning')
    expect(stock).toHaveAttribute('data-tone', 'danger')
  })

  it('renders the action the product passes in', async () => {
    const onReview = vi.fn()
    render(
      <AttentionStrip
        items={[
          {
            action: (
              <button onClick={onReview} type="button">
                Review
              </button>
            ),
            id: 'unpaid',
            label: 'orders awaiting payment',
            value: 3,
          },
        ]}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Review' }))

    expect(onReview).toHaveBeenCalledTimes(1)
  })
})
