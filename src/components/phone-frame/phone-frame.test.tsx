import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PhoneFrame } from './phone-frame'
import type { PhoneFrameSize, PhoneFrameStatusBar } from './phone-frame.types'

const SIZES: Record<PhoneFrameSize, true> = {
  lg: true,
  md: true,
  sm: true,
}

const STATUS_BARS: Record<PhoneFrameStatusBar, true> = {
  auto: true,
  dark: true,
  light: true,
  none: true,
}

function phone(name = 'How it looks in the app') {
  return screen.getByRole('region', {
    name,
  })
}

describe('PhoneFrame', () => {
  it('is a region named by its label, holding the screen and what the app keeps at its foot', () => {
    render(
      <PhoneFrame
        ariaLabel="How it looks in the app"
        footer={<button type="button">Book for R$ 350</button>}
      >
        One-to-one lesson
      </PhoneFrame>,
    )

    expect(within(phone()).getByText('One-to-one lesson')).toBeInTheDocument()
    expect(
      within(phone()).getByRole('button', {
        name: 'Book for R$ 350',
      }),
    ).toBeInTheDocument()
  })

  it('hides the phone itself from assistive technology: the clock, the icons, the indicator', () => {
    const { container } = render(
      <PhoneFrame ariaLabel="How it looks in the app">Lesson</PhoneFrame>,
    )

    expect(screen.getByText('9:41').closest('[aria-hidden]')).not.toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    for (const drawing of container.querySelectorAll('svg')) {
      expect(drawing.closest('[aria-hidden="true"]')).not.toBeNull()
    }
  })

  it('scrolls only the screen: the foot stays out of what scrolls', () => {
    render(
      <PhoneFrame ariaLabel="How it looks in the app" footer="R$ 350">
        Lesson
      </PhoneFrame>,
    )

    const content = screen.getByTestId('phone-frame-content')

    expect(within(content).getByText('Lesson')).toBeInTheDocument()
    expect(within(content).queryByText('R$ 350')).toBeNull()
  })

  it('has no foot when the app keeps nothing there', () => {
    const { rerender } = render(
      <PhoneFrame ariaLabel="How it looks in the app">Lesson</PhoneFrame>,
    )

    expect(screen.queryByTestId('phone-frame-footer')).toBeNull()

    rerender(
      <PhoneFrame ariaLabel="How it looks in the app" footer={null}>
        Lesson
      </PhoneFrame>,
    )
    expect(screen.queryByTestId('phone-frame-footer')).toBeNull()
  })

  it.each(Object.keys(SIZES) as PhoneFrameSize[])(
    'publishes its size: %s',
    (size) => {
      render(
        <PhoneFrame ariaLabel="How it looks in the app" size={size}>
          Lesson
        </PhoneFrame>,
      )

      expect(phone()).toHaveAttribute('data-size', size)
    },
  )

  it.each(Object.keys(STATUS_BARS) as PhoneFrameStatusBar[])(
    'publishes the status bar it writes in: %s',
    (statusBar) => {
      render(
        <PhoneFrame ariaLabel="How it looks in the app" statusBar={statusBar}>
          Lesson
        </PhoneFrame>,
      )

      expect(phone()).toHaveAttribute('data-status-bar', statusBar)
    },
  )

  it('is medium with the screen’s own colour on the status bar when nothing is said', () => {
    render(<PhoneFrame ariaLabel="How it looks in the app">Lesson</PhoneFrame>)

    expect(phone()).toHaveAttribute('data-size', 'md')
    expect(phone()).toHaveAttribute('data-status-bar', 'auto')
  })
})

describe('PhoneFrame with a screenshot', () => {
  it('draws no clock and no indicator over the picture, which has its own', () => {
    const { container } = render(
      <PhoneFrame ariaLabel="The home screen" statusBar="none">
        <img alt="The home screen" src="/home.png" />
      </PhoneFrame>,
    )

    expect(screen.queryByText('9:41')).toBeNull()
    expect(container.querySelector('.phone-frame-home-indicator')).toBeNull()
    expect(screen.getByRole('img')).toBeInTheDocument()
  })

  it('is no region of its own without a name', () => {
    render(
      <PhoneFrame statusBar="none">
        <img alt="The home screen" src="/home.png" />
      </PhoneFrame>,
    )

    expect(screen.queryByRole('region')).toBeNull()
    expect(screen.getByRole('img', { name: 'The home screen' })).toBeVisible()
  })
})
