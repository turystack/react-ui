import { render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { stubInView } from '../../../tests/support/in-view'
import { Steps } from './steps'
import type { StepsFrom, StepsProps } from './steps.types'

const FROM: Record<StepsFrom, true> = {
  lg: true,
  md: true,
  sm: true,
}

let inView: ReturnType<typeof stubInView>

beforeEach(() => {
  inView = stubInView()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderSteps(props: StepsProps = {}) {
  render(
    <Steps {...props}>
      <Steps.Item title="Create the account">Name and place.</Steps.Item>
      <Steps.Item title="Set the prices" />
    </Steps>,
  )
}

describe('Steps', () => {
  it('is an ordered list of headings', () => {
    renderSteps()

    const items = within(screen.getByRole('list')).getAllByRole('listitem')

    expect(screen.getByRole('list').tagName).toBe('OL')
    expect(items).toHaveLength(2)
    expect(
      within(items[0]).getByRole('heading', {
        level: 3,
        name: 'Create the account',
      }),
    ).toBeInTheDocument()
    expect(items[0]).toHaveTextContent('Name and place.')
  })

  it('takes the level the page needs', () => {
    render(
      <Steps>
        <Steps.Item headingLevel={2} title="Create the account" />
      </Steps>,
    )

    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
  })

  it('counts by itself, and not for who puts an icon there', () => {
    render(
      <Steps>
        <Steps.Item title="Counted" />
        <Steps.Item icon={<svg data-testid="flag" />} title="Drawn" />
      </Steps>,
    )
    const [counted, drawn] = screen.getAllByTestId('steps-marker')

    expect(counted.className).toContain('counter(steps)')
    expect(drawn.className).not.toContain('counter(steps')
    expect(drawn).toContainElement(screen.getByTestId('flag'))
    for (const marker of [counted, drawn]) {
      expect(marker).toHaveAttribute('aria-hidden', 'true')
    }
  })

  it('writes 01 when it is padded', () => {
    renderSteps({ padded: true })

    expect(screen.getAllByTestId('steps-marker')[0].className).toContain(
      'decimal-leading-zero',
    )
  })

  it('goes side by side from a different width for each `from`', () => {
    const looks = (Object.keys(FROM) as StepsFrom[]).map((from) => {
      const { container, unmount } = render(
        <Steps from={from}>
          <Steps.Item title="One" />
        </Steps>,
      )
      const look = container.innerHTML

      unmount()

      return look
    })

    expect(new Set(looks).size).toBe(3)
  })

  it('has its line drawn from the start, unless asked to draw it in view', () => {
    renderSteps()
    expect(screen.getByTestId('steps-root')).toHaveAttribute(
      'data-state',
      'shown',
    )
    expect(inView.watched()).toEqual([])
  })

  it('draws the line when it comes into view', () => {
    renderSteps({ animateOnView: true })
    const root = screen.getByTestId('steps-root')

    expect(root).toHaveAttribute('data-state', 'waiting')
    inView.show([root])
    expect(root).toHaveAttribute('data-state', 'shown')
  })

  it('refuses an item with no list around it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(() => render(<Steps.Item title="Alone" />)).toThrow(
      'Steps.Item must be used within Steps',
    )
    vi.restoreAllMocks()
  })
})
