import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Backdrop } from './backdrop'
import type { BackdropIntensity, BackdropPlacement } from './backdrop.types'

const INTENSITIES: Record<BackdropIntensity, true> = {
  lg: true,
  md: true,
  none: true,
  sm: true,
}

const PLACEMENTS: Record<BackdropPlacement, true> = {
  bottom: true,
  center: true,
  top: true,
}

describe('Backdrop', () => {
  it('publishes its defaults, for a theme to tell apart', () => {
    render(<Backdrop>Hero</Backdrop>)

    expect(screen.getByTestId('backdrop-root')).toHaveAttribute(
      'data-intensity',
      'md',
    )
    expect(screen.getByTestId('backdrop-root')).toHaveAttribute(
      'data-placement',
      'top',
    )
    expect(screen.queryByTestId('backdrop-decoration')).toBeNull()
  })

  it.each([
    ['intensity', INTENSITIES],
    ['placement', PLACEMENTS],
  ])('looks different for each %s', (prop, values) => {
    render(
      Object.keys(values).map((value) => (
        <Backdrop key={value} {...{ [prop]: value }}>
          {value}
        </Backdrop>
      )),
    )

    expect(
      new Set(
        screen
          .getAllByTestId('backdrop-root')
          .map((element) => element.className),
      ).size,
    ).toBe(Object.keys(values).length)
  })

  it('keeps a drawing behind the content, and out of what is read', () => {
    render(
      <Backdrop decoration={<canvas data-testid="waves" />}>
        <h1>Hero</h1>
      </Backdrop>,
    )

    expect(screen.getByTestId('backdrop-decoration')).toHaveAttribute(
      'aria-hidden',
      'true',
    )
    expect(screen.getByTestId('backdrop-decoration')).toContainElement(
      screen.getByTestId('waves'),
    )
    expect(screen.getByRole('heading')).toBeVisible()
  })
})
