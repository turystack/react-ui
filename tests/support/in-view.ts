import { act } from '@testing-library/react'
import { vi } from 'vitest'

type Callback = (entries: IntersectionObserverEntry[]) => void

type Arrival = {
  ratio?: number // share of the element on screen; default all of it
  visibleHeight?: number // how much of it is on screen, in px; default 100
}

/** An IntersectionObserver the test drives: nothing is in view until it says so. */
export function stubInView() {
  const observers = new Map<Callback, Set<Element>>()

  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private readonly targets = new Set<Element>()
      constructor(callback: Callback) {
        observers.set(callback, this.targets)
      }
      observe(element: Element) {
        this.targets.add(element)
      }
      unobserve(element: Element) {
        this.targets.delete(element)
      }
      disconnect() {
        this.targets.clear()
      }
    },
  )

  return {
    /** The elements being watched. */
    watched: () => [...observers.values()].flatMap((targets) => [...targets]),
    /** Brings these elements into view, all in the same moment. */
    show: (
      elements: Element[],
      { ratio = 1, visibleHeight = 100 }: Arrival = {},
    ) =>
      act(() => {
        for (const [callback, targets] of observers) {
          const entries = elements
            .filter((element) => targets.has(element))
            .map(
              (target) =>
                ({
                  intersectionRatio: ratio,
                  intersectionRect: {
                    height: visibleHeight,
                  },
                  isIntersecting: ratio > 0,
                  rootBounds: {
                    height: 800,
                  },
                  target,
                }) as IntersectionObserverEntry,
            )

          if (entries.length > 0) {
            callback(entries)
          }
        }
      }),
  }
}
