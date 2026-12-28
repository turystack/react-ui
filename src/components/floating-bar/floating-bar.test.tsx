import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FloatingBar } from './floating-bar'

/** jsdom has no layout: each bar measures the height set here, 60 by default. */
const heights = new Map<string, number>()
let resize: Array<() => void> = []
const disconnect = vi.fn()

beforeEach(() => {
  heights.clear()
  resize = []
  disconnect.mockClear()

  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const height = heights.get(this.getAttribute('aria-label') ?? '') ?? 60

      return new DOMRect(0, 0, 400, height)
    },
  )
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize.push(callback)
      }
      observe() {}
      unobserve() {}
      disconnect = disconnect
    },
  )
})

afterEach(() => {
  vi.restoreAllMocks()
  document.documentElement.removeAttribute('style')
})

function pane() {
  return screen.getByTestId('pane').style.scrollPaddingBottom
}

describe('FloatingBar', () => {
  it('places the start, the middle and the end, in that order', () => {
    render(
      <FloatingBar leftSection="Cancel" rightSection="Create">
        Unsaved
      </FloatingBar>,
    )

    expect(screen.getByTestId('floating-bar')).toHaveTextContent(
      'CancelUnsavedCreate',
    )
    expect(screen.getByTestId('floating-bar-content')).toHaveTextContent(
      'Unsaved',
    )
  })

  it('draws no empty section', () => {
    render(<FloatingBar />)

    expect(screen.getByTestId('floating-bar')).toBeEmptyDOMElement()
  })

  it('is a named group only when it has a label', () => {
    const { rerender } = render(<FloatingBar rightSection="Create" />)

    expect(screen.queryByRole('group')).not.toBeInTheDocument()

    rerender(<FloatingBar label="Form actions" rightSection="Create" />)

    expect(
      screen.getByRole('group', {
        name: 'Form actions',
      }),
    ).toBeInTheDocument()
  })

  it('stays inside the form, so its submit button submits', async () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault(),
    )

    render(
      <form onSubmit={onSubmit}>
        <FloatingBar rightSection={<button type="submit">Create</button>} />
      </form>,
    )
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Create',
      }),
    )

    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('reserves its height on the nearest scroll container only', () => {
    render(
      <div data-testid="outer" style={{ overflowY: 'auto' }}>
        <div data-testid="pane" style={{ overflowY: 'scroll' }}>
          <div>
            <FloatingBar />
          </div>
        </div>
      </div>,
    )

    expect(pane()).toBe('68px')
    expect(screen.getByTestId('outer').style.scrollPaddingBottom).toBe('')
    expect(document.documentElement.style.scrollPaddingBottom).toBe('')
  })

  it('adds the gap it keeps from the bottom edge and the pane padding', () => {
    const computed = window.getComputedStyle.bind(window)
    vi.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
      const style = computed(element)

      return element.classList.contains('floating-bar-root')
        ? ({
            bottom: '16px',
          } as CSSStyleDeclaration)
        : style
    })

    render(
      <div
        data-testid="pane"
        style={{
          overflowY: 'auto',
          paddingBottom: '24px',
        }}
      >
        <FloatingBar />
      </div>,
    )

    expect(pane()).toBe('108px')
  })

  it('falls back to the page and gives its previous value back', () => {
    document.documentElement.style.scrollPaddingBottom = '12px'

    const { unmount } = render(<FloatingBar />)

    expect(document.documentElement.style.scrollPaddingBottom).toBe('68px')

    unmount()

    expect(document.documentElement.style.scrollPaddingBottom).toBe('12px')
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('follows its own height', () => {
    render(<FloatingBar label="Actions" />)

    heights.set('Actions', 100)
    for (const callback of resize) {
      callback()
    }

    expect(document.documentElement.style.scrollPaddingBottom).toBe('108px')
  })

  it('restores the original value after the double effects of StrictMode', () => {
    document.documentElement.style.scrollPaddingBottom = '12px'

    const { unmount } = render(
      <StrictMode>
        <FloatingBar />
      </StrictMode>,
    )

    expect(document.documentElement.style.scrollPaddingBottom).toBe('68px')

    unmount()

    expect(document.documentElement.style.scrollPaddingBottom).toBe('12px')
  })

  it('reserves the tallest of two bars, whichever leaves first', () => {
    heights.set('Tall', 90)

    const bars = (labels: string[]) => (
      <div
        data-testid="pane"
        style={{
          overflowY: 'auto',
        }}
      >
        {labels.map((label) => (
          <FloatingBar key={label} label={label} />
        ))}
      </div>
    )
    const { rerender } = render(bars(['Tall', 'Short']))

    expect(pane()).toBe('98px')

    rerender(bars(['Short']))

    expect(pane()).toBe('68px')

    rerender(bars([]))

    expect(pane()).toBe('')
  })
})
