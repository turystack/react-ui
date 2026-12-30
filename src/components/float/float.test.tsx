import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Float } from './float'
import type { FloatDelay, FloatDistance, FloatSpeed } from './float.types'

const DELAYS: Record<FloatDelay, true> = {
  lg: true,
  md: true,
  none: true,
  sm: true,
}

const DISTANCES: Record<FloatDistance, true> = {
  lg: true,
  md: true,
  sm: true,
}

const SPEEDS: Record<FloatSpeed, true> = {
  fast: true,
  normal: true,
  slow: true,
}

const looks = () =>
  new Set(
    screen.getAllByTestId('float-root').map((element) => element.className),
  ).size

describe('Float', () => {
  it('holds what it is given', () => {
    render(
      <Float>
        <img alt="The app" src="/app.png" />
      </Float>,
    )

    expect(screen.getByTestId('float-root')).toContainElement(
      screen.getByRole('img', { name: 'The app' }),
    )
  })

  it.each([
    ['delay', DELAYS],
    ['distance', DISTANCES],
    ['speed', SPEEDS],
  ])('drifts differently for each %s', (prop, values) => {
    render(
      Object.keys(values).map((value) => (
        <Float key={value} {...{ [prop]: value }}>
          {value}
        </Float>
      )),
    )

    expect(looks()).toBe(Object.keys(values).length)
  })
})
