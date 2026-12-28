import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { componentMessagesPtBr } from '@turystack/react-i18n'
import { describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/button'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { Unavailable } from './unavailable'

const REASON = 'Usage reports start on the Business contract'

describe('Unavailable', () => {
  it('states the reason under a default title, with a lock and no retry', () => {
    render(<Unavailable reason={REASON} />)

    const card = screen.getByTestId('unavailable')
    expect(within(card).getByTestId('empty-state-title')).toHaveTextContent(
      'Not available',
    )
    expect(
      within(card).getByTestId('empty-state-description'),
    ).toHaveTextContent(REASON)
    expect(card.querySelector('.empty-state-icon svg')).not.toBeNull()
    expect(within(card).queryByRole('button')).toBeNull()
  })

  it('takes the title the surface gives it', () => {
    render(<Unavailable reason={REASON} title="Usage reports" />)

    expect(screen.getByTestId('empty-state-title')).toHaveTextContent(
      'Usage reports',
    )
  })

  it('reads its default title from the labels in scope', () => {
    render(
      <TuryMessagesProvider messages={componentMessagesPtBr}>
        <Unavailable reason="Os relatórios começam no contrato Business" />
      </TuryMessagesProvider>,
    )

    expect(screen.getByTestId('empty-state-title')).toHaveTextContent(
      'Indisponível',
    )
  })

  it('offers the path that unlocks it, reachable by keyboard', async () => {
    const user = userEvent.setup()
    const onCompare = vi.fn()

    render(
      <Unavailable
        action={<Button onClick={onCompare}>Compare contracts</Button>}
        reason={REASON}
      />,
    )

    await user.tab()
    const action = screen.getByRole('button', { name: 'Compare contracts' })
    expect(action).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(onCompare).toHaveBeenCalledOnce()
  })

  it.each([
    ['empty', ''],
    ['blank', '   '],
    ['missing', undefined],
  ])('never renders a reasonless card when the reason is %s', (_, reason) => {
    render(<Unavailable reason={reason} />)

    expect(screen.getByTestId('empty-state-description')).toHaveTextContent(
      'This is not available to you right now.',
    )
  })

  it('reads the fallback reason from the labels in scope', () => {
    render(
      <TuryMessagesProvider messages={componentMessagesPtBr}>
        <Unavailable reason="" />
      </TuryMessagesProvider>,
    )

    expect(screen.getByTestId('empty-state-description')).toHaveTextContent(
      'Isto não está disponível para você no momento.',
    )
  })

  it('takes a custom icon in place of the lock', () => {
    render(
      <Unavailable icon={<svg data-testid="plan-icon" />} reason={REASON} />,
    )

    expect(screen.getByTestId('plan-icon')).toBeInTheDocument()
  })
})

describe('Unavailable accessibility', () => {
  it('keeps the icon away from assistive technology, which the title already tells', () => {
    render(<Unavailable reason={REASON} />)

    const icon = screen
      .getByTestId('unavailable')
      .querySelector('.empty-state-icon')
    expect(icon).toHaveAttribute('aria-hidden', 'true')
  })

  it('stays a paragraph inside a region that has its heading', () => {
    render(<Unavailable reason={REASON} />)

    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('becomes the heading when the card is the region itself', () => {
    render(
      <Unavailable headingLevel={2} reason={REASON} title="Usage reports" />,
    )

    expect(
      screen.getByRole('heading', { level: 2, name: 'Usage reports' }),
    ).toBeInTheDocument()
    // The reason stays body copy, read right after the heading.
    expect(screen.getByText(REASON).tagName).toBe('P')
  })

  it('exposes no live region: a refusal is the state of the page, not an alert', () => {
    render(<Unavailable reason={REASON} />)

    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })
})

describe('Unavailable axes', () => {
  it('publishes its default size and edge on its own root', () => {
    render(<Unavailable reason={REASON} />)

    const root = screen.getByTestId('unavailable')
    expect(root).toHaveClass('unavailable')
    expect(root).toHaveAttribute('data-size', 'md')
    expect(root).toHaveAttribute('data-variant', 'outlined')
  })

  it('draws the dashed edge of a region when outlined', () => {
    render(<Unavailable reason={REASON} />)

    expect(screen.getByTestId('empty-state')).toHaveAttribute(
      'data-bordered',
      'dashed',
    )
  })

  it('draws no edge when plain, and hands its size to the card', () => {
    render(<Unavailable reason={REASON} size="sm" variant="plain" />)

    const root = screen.getByTestId('unavailable')
    expect(root).toHaveAttribute('data-size', 'sm')
    expect(root).toHaveAttribute('data-variant', 'plain')

    const card = screen.getByTestId('empty-state')
    expect(card).toHaveAttribute('data-bordered', 'none')
    expect(card).toHaveAttribute('data-size', 'sm')
  })
})
