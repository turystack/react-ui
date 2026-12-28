import { useLayoutEffect, useRef } from 'react'
import { tv } from 'tailwind-variants'

import type { FloatingBarProps } from './floating-bar.types'

const styles = tv({
  slots: {
    content:
      'floating-bar-content min-w-0 grow basis-40 text-muted-foreground text-sm',
    leftSection:
      'floating-bar-left-section flex min-w-0 max-w-full flex-wrap items-center gap-2',
    rightSection:
      'floating-bar-right-section ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2',
    // The margin is the same as the offset: at the end of the scroll the bar
    // already rests there, instead of being pushed up over the last field.
    root: [
      'floating-bar-root sticky bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-30',
      'mb-[calc(1rem+env(safe-area-inset-bottom,0px))]',
      'flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2',
      'rounded-xl border border-border bg-popover px-4 py-3 shadow-lg',
      'text-popover-foreground [--surface:var(--popover)]',
    ],
  },
})

/** Room between the field and the bar, enough for the field's focus ring. */
const FOCUS_ROOM = 8

type Reservation = {
  heights: Map<HTMLElement, number>
  previous: string
}

/**
 * What the mounted bars reserve on each scroll container. Kept per container,
 * not per bar: the value to restore is the one from before the first bar, and
 * bars may leave in any order.
 */
const reservations = new WeakMap<HTMLElement, Reservation>()

function pixels(value: string) {
  return Number.parseFloat(value) || 0
}

function findScrollContainer(bar: HTMLElement): HTMLElement {
  const { body, documentElement } = document

  for (
    let parent = bar.parentElement;
    parent && parent !== body && parent !== documentElement;
    parent = parent.parentElement
  ) {
    const { overflowY } = window.getComputedStyle(parent)

    if (overflowY === 'auto' || overflowY === 'scroll') {
      return parent
    }
  }

  return documentElement
}

function reserve(container: HTMLElement, bar: HTMLElement, height: number) {
  const reservation = reservations.get(container) ?? {
    heights: new Map<HTMLElement, number>(),
    previous: container.style.scrollPaddingBottom,
  }

  reservation.heights.set(bar, height)
  reservations.set(container, reservation)
  container.style.scrollPaddingBottom = `${Math.max(...reservation.heights.values())}px`
}

function release(container: HTMLElement, bar: HTMLElement) {
  const reservation = reservations.get(container)

  if (!reservation) {
    return
  }

  reservation.heights.delete(bar)

  if (reservation.heights.size > 0) {
    container.style.scrollPaddingBottom = `${Math.max(...reservation.heights.values())}px`

    return
  }

  container.style.scrollPaddingBottom = reservation.previous
  reservations.delete(container)
}

/** Keeps a field the browser scrolls into view from stopping behind the bar. */
function useScrollRoom() {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const bar = ref.current

    if (!bar) {
      return
    }

    const container = findScrollContainer(bar)
    const measure = () => {
      // Sticky pins inside the container's own padding, not at its edge.
      const gap =
        pixels(window.getComputedStyle(bar).bottom) +
        pixels(window.getComputedStyle(container).paddingBottom)
      const { height } = bar.getBoundingClientRect()

      reserve(container, bar, Math.ceil(height + gap) + FOCUS_ROOM)
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(bar, {
      box: 'border-box',
    })

    return () => {
      observer.disconnect()
      release(container, bar)
    }
  }, [])

  return ref
}

export function FloatingBar({
  children,
  label,
  leftSection,
  rightSection,
}: FloatingBarProps) {
  const ref = useScrollRoom()
  const slots = styles()
  const group = label
    ? {
        'aria-label': label,
        role: 'group',
      }
    : undefined

  return (
    <div
      {...group}
      className={slots.root()}
      data-testid="floating-bar"
      ref={ref}
    >
      {leftSection ? (
        <div
          className={slots.leftSection()}
          data-testid="floating-bar-left-section"
        >
          {leftSection}
        </div>
      ) : null}
      {children ? (
        <div className={slots.content()} data-testid="floating-bar-content">
          {children}
        </div>
      ) : null}
      {rightSection ? (
        <div
          className={slots.rightSection()}
          data-testid="floating-bar-right-section"
        >
          {rightSection}
        </div>
      ) : null}
    </div>
  )
}
