import { render, screen } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { stubInView } from '../../../tests/support/in-view'
import { Reveal } from './reveal'
import type {
  RevealDelay,
  RevealEffect,
  RevealSpeed,
  RevealStagger,
} from './reveal.types'

/** jsdom has no `getAnimations`; the setup does not add it because closing an overlay reads it. */
function stubFinishedAnimation(animationName: string) {
  Element.prototype.getAnimations = () => [
    {
      animationName,
      playState: 'finished',
    } as unknown as Animation,
  ]
}

const EFFECTS: Record<RevealEffect, true> = {
  down: true,
  fade: true,
  left: true,
  right: true,
  up: true,
  zoom: true,
}

const DELAYS: Record<RevealDelay, string> = {
  lg: '400ms',
  md: '200ms',
  none: '',
  sm: '100ms',
  xl: '600ms',
}

const SPEEDS: Record<RevealSpeed, true> = {
  fast: true,
  normal: true,
  slow: true,
}

const STAGGERS: Record<RevealStagger, string> = {
  lg: '150ms',
  md: '90ms',
  sm: '60ms',
}

let inView: ReturnType<typeof stubInView>

beforeEach(() => {
  inView = stubInView()
})

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'getAnimations')
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const reveals = () => screen.getAllByTestId('reveal-root')
const states = () => reveals().map((element) => element.dataset.state)
const delays = () => reveals().map((element) => element.style.transitionDelay)

describe('Reveal', () => {
  it('keeps the content in the page from the start, waiting to be seen', () => {
    render(<Reveal>Plans</Reveal>)

    expect(screen.getByText('Plans')).toBeInTheDocument()
    expect(states()).toEqual(['waiting'])
  })

  it('plays once it is in view, and never goes back', () => {
    render(<Reveal>Plans</Reveal>)

    inView.show(reveals())
    expect(states()).toEqual(['shown'])

    expect(inView.watched()).toEqual([])
    inView.show(reveals(), { ratio: 0 })
    expect(states()).toEqual(['shown'])
  })

  it('does not play for an edge of it, and does for a tall one that fills enough of the screen', () => {
    render(<Reveal>Plans</Reveal>)

    inView.show(reveals(), { ratio: 0.02, visibleHeight: 20 })
    expect(states()).toEqual(['waiting'])

    inView.show(reveals(), { ratio: 0.05, visibleHeight: 200 })
    expect(states()).toEqual(['shown'])
  })

  it.each(Object.keys(EFFECTS) as RevealEffect[])('comes by %s', (effect) => {
    render(<Reveal effect={effect}>Plans</Reveal>)

    expect(reveals()[0]).toHaveAttribute('data-effect', effect)
  })

  it('looks different for each effect and each speed', () => {
    render(
      <>
        {(Object.keys(EFFECTS) as RevealEffect[]).map((effect) => (
          <Reveal effect={effect} key={effect}>
            {effect}
          </Reveal>
        ))}
        {(Object.keys(SPEEDS) as RevealSpeed[]).map((speed) => (
          <Reveal effect="up" key={speed} speed={speed}>
            {speed}
          </Reveal>
        ))}
      </>,
    )

    // `up` at the normal speed is in both lists.
    expect(new Set(reveals().map((element) => element.className)).size).toBe(8)
  })

  it.each(Object.entries(DELAYS) as [RevealDelay, string][])(
    'waits %s',
    (delay, wait) => {
      render(<Reveal delay={delay}>Plans</Reveal>)

      expect(delays()).toEqual([wait])
    },
  )

  it('shows at once where the browser cannot tell what is in view', () => {
    vi.stubGlobal('IntersectionObserver', undefined)
    render(<Reveal>Plans</Reveal>)

    expect(states()).toEqual(['shown'])
  })

  it('does not hide again what the stylesheet showed while the scripts were late', () => {
    stubFinishedAnimation('reveal-failsafe')
    render(<Reveal>Plans</Reveal>)

    expect(states()).toEqual(['shown'])
  })

  it('is not taken for shown by the animation of something inside it', () => {
    stubFinishedAnimation('enter')
    render(<Reveal>Plans</Reveal>)

    expect(states()).toEqual(['waiting'])
  })

  it('leaves nothing watched behind, in strict mode too', () => {
    const { unmount } = render(
      <StrictMode>
        <Reveal>Plans</Reveal>
      </StrictMode>,
    )

    expect(inView.watched()).toHaveLength(1)
    unmount()
    expect(inView.watched()).toEqual([])
  })
})

describe('Reveal.Group', () => {
  it.each(Object.entries(STAGGERS) as [RevealStagger, string][])(
    'plays neighbours one after the other, %s apart',
    (stagger, step) => {
      render(
        <Reveal.Group stagger={stagger}>
          <Reveal>One</Reveal>
          <Reveal>Two</Reveal>
        </Reveal.Group>,
      )

      inView.show(reveals())

      expect(delays()).toEqual(['', step])
    },
  )

  it('counts in reading order, whatever order the browser reports', () => {
    render(
      <Reveal.Group>
        <Reveal>One</Reveal>
        <div>
          <Reveal>Two</Reveal>
        </div>
        <Reveal>Three</Reveal>
      </Reveal.Group>,
    )

    inView.show([...reveals()].reverse())

    expect(delays()).toEqual(['', '90ms', '180ms'])
  })

  it('starts again for a row reached later, on top of its own delay', () => {
    render(
      <Reveal.Group>
        <Reveal>One</Reveal>
        <Reveal>Two</Reveal>
        <Reveal delay="sm">Three</Reveal>
        <Reveal delay="sm">Four</Reveal>
      </Reveal.Group>,
    )
    const [one, two, three, four] = reveals()

    inView.show([one, two])
    inView.show([three, four])

    expect(delays()).toEqual(['', '90ms', '100ms', '190ms'])
  })

  it('does not keep the last of a long row waiting', () => {
    render(
      <Reveal.Group>
        {Array.from({ length: 12 }, (_, index) => (
          <Reveal key={index}>{index}</Reveal>
        ))}
      </Reveal.Group>,
    )

    inView.show(reveals())

    expect(delays().at(-1)).toBe('720ms')
  })

  it('counts each group on its own', () => {
    render(
      <>
        <Reveal.Group>
          <Reveal>One</Reveal>
        </Reveal.Group>
        <Reveal.Group>
          <Reveal>Two</Reveal>
        </Reveal.Group>
      </>,
    )

    inView.show(reveals())

    expect(delays()).toEqual(['', ''])
  })
})
