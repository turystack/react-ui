import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button } from '@/components/button'
import { Confirm } from '@/components/confirm'
import { Modal } from '@/components/modal'
import { Stepper } from '@/components/stepper'
import { Tabs } from '@/components/tabs'
import { TuryProvider } from '@/components/tury-provider'

import { Sheet } from './sheet'
import { ComposedSheet } from './sheet.composed'
import type { SheetProps } from './sheet.types'

describe('Sheet', () => {
  it('renders no dialog while closed', () => {
    render(
      <Sheet open={false}>
        <Sheet.Body>Filters</Sheet.Body>
      </Sheet>,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('takes its accessible name and description from the header', () => {
    render(
      <Sheet open>
        <Sheet.Header>
          <Sheet.Header.Title>Filters</Sheet.Header.Title>
          <Sheet.Header.Description>
            Narrow the results
          </Sheet.Header.Description>
        </Sheet.Header>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Filters' })
    expect(dialog).toHaveAccessibleDescription('Narrow the results')
  })

  it('reports the closing when the close button is pressed', async () => {
    const onChange = vi.fn()
    render(
      <Sheet onChange={onChange} open>
        <Sheet.Header closable>
          <Sheet.Header.Title>Filters</Sheet.Header.Title>
        </Sheet.Header>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    // The headless dialog appends its own event-detail argument, so the
    // delivered open state is read positionally instead of by whole-call shape.
    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('reports the closing when the backdrop is pressed', async () => {
    const onChange = vi.fn()
    render(
      <Sheet onChange={onChange} open>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    await userEvent.click(screen.getByTestId('sheet-backdrop'))

    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('reports the closing when Escape is pressed', async () => {
    const onChange = vi.fn()
    render(
      <Sheet onChange={onChange} open>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    await userEvent.keyboard('{Escape}')

    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('stays open while open is held true by the consumer', async () => {
    render(
      <Sheet onChange={vi.fn()} open>
        <Sheet.Header closable>
          <Sheet.Header.Title>Filters</Sheet.Header.Title>
        </Sheet.Header>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    await userEvent.keyboard('{Escape}')

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('keeps the sheet open when its own content is clicked', async () => {
    const onChange = vi.fn()
    render(
      <Sheet onChange={onChange} open>
        <Sheet.Body>
          <button type="button">Apply</button>
        </Sheet.Body>
      </Sheet>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Apply' }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('renders no close button unless the header is closable', () => {
    render(
      <Sheet open>
        <Sheet.Header>
          <Sheet.Header.Title>Filters</Sheet.Header.Title>
        </Sheet.Header>
      </Sheet>,
    )

    expect(
      screen.queryByRole('button', { name: 'Close' }),
    ).not.toBeInTheDocument()
  })

  it('gives the body the minimum height it was asked for', () => {
    render(
      <Sheet open>
        <Sheet.Body minHeight="25rem">filter controls</Sheet.Body>
      </Sheet>,
    )

    expect(screen.getByTestId('sheet-body')).toHaveStyle({
      minHeight: '25rem',
    })
  })

  it('leaves the body height to the layout when none is asked for', () => {
    render(
      <Sheet open>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    expect(screen.getByTestId('sheet-body')).not.toHaveAttribute('style')
  })

  it('keeps the footer actions reachable, bordered or not', () => {
    const { rerender } = render(
      <Sheet open>
        <Sheet.Footer>
          <button type="button">Apply</button>
        </Sheet.Footer>
      </Sheet>,
    )
    expect(screen.getByRole('button', { name: 'Apply' })).toBeEnabled()

    rerender(
      <Sheet open>
        <Sheet.Footer bordered>
          <button type="button">Apply</button>
        </Sheet.Footer>
      </Sheet>,
    )
    expect(screen.getByRole('button', { name: 'Apply' })).toBeEnabled()
  })

  it('keeps the header content reachable when bordered', () => {
    render(
      <Sheet open>
        <Sheet.Header bordered closable>
          <Sheet.Header.Title>Filters</Sheet.Header.Title>
        </Sheet.Header>
      </Sheet>,
    )

    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeEnabled()
  })
})

describe.each(['top', 'right', 'bottom', 'left'] as const)(
  'Sheet side %s',
  (side) => {
    it('announces the edge it slid in from', () => {
      render(
        <Sheet open side={side}>
          <Sheet.Body>filter controls</Sheet.Body>
        </Sheet>,
      )

      expect(screen.getByRole('dialog')).toHaveAttribute('data-side', side)
    })
  },
)

describe('Sheet side default', () => {
  it('slides in from the right when no side is given', () => {
    render(
      <Sheet open>
        <Sheet.Body>filter controls</Sheet.Body>
      </Sheet>,
    )

    expect(screen.getByRole('dialog')).toHaveAttribute('data-side', 'right')
  })
})

describe.each(['sm', 'md', 'lg', 'xl', '2xl', 'full'] as const)(
  'Sheet size %s',
  (size) => {
    it('stays a reachable dialog', () => {
      render(
        <Sheet open side="left" size={size}>
          <Sheet.Header>
            <Sheet.Header.Title>Filters</Sheet.Header.Title>
          </Sheet.Header>
        </Sheet>,
      )

      expect(
        screen.getByRole('dialog', { name: 'Filters' }),
      ).toBeInTheDocument()
    })
  },
)

describe('Sheet inside a provider that names a portal container', () => {
  let container: HTMLElement

  beforeEach(() => {
    container = document.createElement('div')
    document.body.append(container)
  })

  afterEach(() => {
    cleanup()
    container.remove()
  })

  it('mounts the dialog inside the named container', () => {
    render(
      <TuryProvider portalContainer={container}>
        <Sheet open>
          <Sheet.Body>Filters</Sheet.Body>
        </Sheet>
      </TuryProvider>,
    )

    expect(container).toContainElement(screen.getByRole('dialog'))
  })

  it('leaves the dialog on the body when no container is named', () => {
    render(
      <TuryProvider>
        <Sheet open>
          <Sheet.Body>Filters</Sheet.Body>
        </Sheet>
      </TuryProvider>,
    )

    expect(container).not.toContainElement(screen.getByRole('dialog'))
  })
})

describe('Sheet floating, non-modal', () => {
  it('covers the page with a backdrop while it is modal', () => {
    render(
      <Sheet open>
        <Sheet.Body>panel</Sheet.Body>
      </Sheet>,
    )

    expect(screen.getByTestId('sheet-backdrop')).toBeInTheDocument()
  })

  it('renders no backdrop at all when it is not modal', () => {
    render(
      <Sheet modal={false} open side="bottom" variant="floating">
        <Sheet.Body>bar</Sheet.Body>
      </Sheet>,
    )

    expect(screen.queryByTestId('sheet-backdrop')).not.toBeInTheDocument()
    expect(screen.getByTestId('sheet-popup')).toBeInTheDocument()
  })

  it('sits inset and rounded when it floats', () => {
    render(
      <Sheet modal={false} open side="bottom" variant="floating">
        <Sheet.Body>bar</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')

    expect(popup).toHaveAttribute('data-variant', 'floating')
    expect(popup.className).toContain('rounded-xl')
    expect(popup.className).toContain('bottom-4')
    expect(popup.className).not.toContain('inset-x-0')
  })

  it('still fills the edge it slid from by default', () => {
    render(
      <Sheet open side="bottom">
        <Sheet.Body>panel</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')

    expect(popup).toHaveAttribute('data-variant', 'default')
    expect(popup.className).toContain('inset-x-0')
  })

  it('closes on Escape, which a floating bar still answers to', async () => {
    const onChange = vi.fn()

    render(
      <Sheet
        dismissible={false}
        modal={false}
        onChange={onChange}
        open
        side="bottom"
        variant="floating"
      >
        <Sheet.Body>bar</Sheet.Body>
      </Sheet>,
    )

    await userEvent.keyboard('{Escape}')

    expect(onChange).toHaveBeenCalledWith(false)
  })
})

describe('Sheet scrim', () => {
  it('dims the page with the shared overlay token, blurred', () => {
    render(
      <Sheet open>
        <Sheet.Body>panel</Sheet.Body>
      </Sheet>,
    )

    const backdrop = screen.getByTestId('sheet-backdrop')
    expect(backdrop).toHaveClass('bg-overlay', 'backdrop-blur-overlay')
    expect(backdrop.className).not.toMatch(/bg-black/)
  })
})

describe('ComposedSheet finalFocus', () => {
  function Harness({ redirect }: { redirect: boolean }) {
    const [open, setOpen] = useState(false)
    const target = useRef<HTMLButtonElement>(null)

    return (
      <>
        <button onClick={() => setOpen(true)} type="button">
          Open
        </button>
        <button ref={target} type="button">
          Target
        </button>
        <ComposedSheet
          finalFocus={redirect ? target : undefined}
          onChange={setOpen}
          open={open}
        >
          <ComposedSheet.Body>panel</ComposedSheet.Body>
        </ComposedSheet>
      </>
    )
  }

  it('sends focus where the composer says once the sheet closes', async () => {
    const user = userEvent.setup()
    render(<Harness redirect />)

    await user.click(screen.getByRole('button', { name: 'Open' }))
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Target' })).toHaveFocus(),
    )
  })

  it('returns focus to the control that opened it by default', async () => {
    const user = userEvent.setup()
    render(<Harness redirect={false} />)

    await user.click(screen.getByRole('button', { name: 'Open' }))
    await screen.findByRole('dialog')
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus(),
    )
  })
})

describe('Sheet size full', () => {
  it('covers the whole width of a side sheet, with no cap at any width', () => {
    render(
      <Sheet open side="right" size="full">
        <Sheet.Body>menu</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveClass('w-full', 'sm:max-w-none')
    expect(popup).not.toHaveClass('w-3/4')
    expect(popup).not.toHaveClass('sm:max-w-sm')
    expect(popup).toHaveAttribute('data-size', 'full')
  })

  it('covers the whole height of a top or bottom sheet', () => {
    render(
      <Sheet open side="top" size="full">
        <Sheet.Body>menu</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveClass('h-full', 'max-h-none')
    expect(popup).not.toHaveClass('h-auto')
  })

  it('keeps the inset of a floating sheet', () => {
    render(
      <Sheet open side="left" size="full" variant="floating">
        <Sheet.Body>menu</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveClass('w-[calc(100%-2rem)]', 'max-w-none', 'left-4')
    expect(popup).not.toHaveClass('w-full')
  })

  it('leaves the other sizes capped', () => {
    render(
      <Sheet open side="right" size="lg">
        <Sheet.Body>panel</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveClass('w-3/4', 'sm:max-w-2xl')
    expect(popup).not.toHaveClass('w-full')
  })
})

describe('Sheet axes', () => {
  it('publishes its default variant, and no size when none was chosen', () => {
    render(
      <Sheet open>
        <Sheet.Body>panel</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveAttribute('data-variant', 'default')
    expect(popup).not.toHaveAttribute('data-size')
  })

  it('publishes the size and variant it was given', () => {
    render(
      <Sheet open side="left" size="xl" variant="floating">
        <Sheet.Body>panel</Sheet.Body>
      </Sheet>,
    )

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveAttribute('data-size', 'xl')
    expect(popup).toHaveAttribute('data-variant', 'floating')
  })
})

describe('Sheet.Rail', () => {
  function RailSheet({ side }: { side?: 'start' | 'end' }) {
    return (
      <Sheet open size="lg">
        <Sheet.Header>
          <Sheet.Header.Title>New client</Sheet.Header.Title>
        </Sheet.Header>
        <Sheet.Rail side={side} title="Steps">
          <p>Rail content</p>
        </Sheet.Rail>
        <Sheet.Body>Body</Sheet.Body>
        <Sheet.Footer>Footer</Sheet.Footer>
      </Sheet>
    )
  }

  it('lays the rail beside a pane holding the other parts in order', () => {
    render(<RailSheet />)

    const layout = screen.getByTestId('sheet-layout')
    const pane = screen.getByTestId('sheet-pane')
    const rail = screen.getByTestId('sheet-rail')
    expect(layout.parentElement).toBe(screen.getByTestId('sheet-popup'))
    expect(layout.children).toHaveLength(2)
    expect(layout.firstElementChild).toBe(rail)
    expect(rail).toHaveTextContent('Rail content')
    expect(rail).toHaveClass(
      'sheet-rail',
      'w-56',
      'overflow-y-auto',
      'border-e',
    )
    expect(
      [...pane.children].map((child) => child.getAttribute('data-testid')),
    ).toEqual(['sheet-header', 'sheet-body', 'sheet-footer'])
    expect(screen.getByRole('dialog', { name: 'New client' })).toBeVisible()
  })

  it('shows its title and publishes the start side by default', () => {
    render(<RailSheet />)

    expect(screen.getByTestId('sheet-rail-title')).toHaveTextContent('Steps')
    expect(screen.getByTestId('sheet-rail')).toHaveAttribute(
      'data-side',
      'start',
    )
  })

  it('follows the pane in the DOM on the end side', () => {
    render(<RailSheet side="end" />)

    const rail = screen.getByTestId('sheet-rail')
    expect(rail).toHaveAttribute('data-side', 'end')
    expect(rail).toHaveClass('border-s')
    expect(screen.getByTestId('sheet-layout').lastElementChild).toBe(rail)
    expect(screen.getByTestId('sheet-layout').firstElementChild).toBe(
      screen.getByTestId('sheet-pane'),
    )
  })

  it('renders no title row when none is given', () => {
    render(
      <Sheet open>
        <Sheet.Rail>
          <p>Rail content</p>
        </Sheet.Rail>
        <Sheet.Body>Body</Sheet.Body>
      </Sheet>,
    )

    expect(screen.queryByTestId('sheet-rail-title')).not.toBeInTheDocument()
  })

  it('leaves the children in place when there is no rail', () => {
    render(
      <Sheet open>
        <Sheet.Body>Body</Sheet.Body>
      </Sheet>,
    )

    expect(screen.queryByTestId('sheet-layout')).not.toBeInTheDocument()
    expect(screen.getByTestId('sheet-body').parentElement).toBe(
      screen.getByTestId('sheet-popup'),
    )
  })

  it.each(['top', 'bottom'] as const)(
    'is the same column on a %s sheet',
    (side) => {
      render(
        <Sheet open side={side}>
          <Sheet.Rail>
            <p>Rail content</p>
          </Sheet.Rail>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet>,
      )

      expect(screen.getByTestId('sheet-layout')).toHaveClass('flex-row')
      expect(screen.getByTestId('sheet-rail')).toHaveClass('w-56')
    },
  )
})

describe('Sheet scrolling', () => {
  it('scrolls the body only, keeping header and footer in place', () => {
    render(
      <Sheet open>
        <Sheet.Header>
          <Sheet.Header.Title>Filters</Sheet.Header.Title>
        </Sheet.Header>
        <Sheet.Body>filter controls</Sheet.Body>
        <Sheet.Footer>Footer</Sheet.Footer>
      </Sheet>,
    )

    expect(screen.getByTestId('sheet-popup')).toHaveClass(
      'flex-col',
      'overflow-hidden',
    )
    expect(screen.getByTestId('sheet-header')).toHaveClass('shrink-0')
    expect(screen.getByTestId('sheet-footer')).toHaveClass('shrink-0')
    expect(screen.getByTestId('sheet-body')).toHaveClass(
      'min-h-0',
      'flex-1',
      'overflow-y-auto',
    )
  })

  it.each([
    ['bottom', 'default', 'max-h-[min(calc(100dvh-1rem),calc(100%-1rem))]'],
    ['top', 'default', 'max-h-[min(calc(100dvh-1rem),calc(100%-1rem))]'],
    ['left', 'floating', 'max-h-[min(calc(100dvh-2rem),calc(100%-2rem))]'],
    ['right', 'floating', 'max-h-[min(calc(100dvh-2rem),calc(100%-2rem))]'],
  ] as const)(
    'caps a %s %s sheet by the viewport and by its container too',
    (side, variant, cap) => {
      render(
        <Sheet open side={side} variant={variant}>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet>,
      )

      expect(screen.getByTestId('sheet-popup')).toHaveClass(cap)
    },
  )

  it('keeps the pane a column that only lets the body scroll', () => {
    render(
      <Sheet open>
        <Sheet.Rail>Rail</Sheet.Rail>
        <Sheet.Body>Body</Sheet.Body>
      </Sheet>,
    )

    expect(screen.getByTestId('sheet-layout')).toHaveClass(
      'min-h-0',
      'overflow-hidden',
    )
    expect(screen.getByTestId('sheet-pane')).toHaveClass('flex-col', 'min-h-0')
  })
})

describe('Sheet.Footer progress', () => {
  it('draws no bar without progress', () => {
    render(
      <Sheet open>
        <Sheet.Footer>Footer</Sheet.Footer>
      </Sheet>,
    )

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('is a named progressbar valued as a percentage', () => {
    render(
      <Sheet open>
        <Sheet.Footer bordered progress={2 / 3}>
          Footer
        </Sheet.Footer>
      </Sheet>,
    )

    const bar = screen.getByRole('progressbar', { name: 'Progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '67')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(screen.getByTestId('sheet-footer')).toContainElement(bar)
    expect(bar).toHaveClass('sheet-footer-progress')
    expect(bar).not.toHaveClass('modal-footer-progress')
  })

  it('sets the indicator width to the fraction', () => {
    render(
      <Sheet open>
        <Sheet.Footer progress={0.5}>Footer</Sheet.Footer>
      </Sheet>,
    )

    const indicator = screen.getByTestId('sheet-footer-progress-indicator')
    expect(indicator.style.width).toBe('50%')
    expect(indicator).toHaveClass(
      'sheet-footer-progress-indicator',
      'motion-reduce:transition-none',
    )
  })

  it.each([
    [-0.5, '0'],
    [1.5, '100'],
    [Number.NaN, '0'],
  ])('clamps %s to %s', (progress, expected) => {
    render(
      <Sheet open>
        <Sheet.Footer progress={progress}>Footer</Sheet.Footer>
      </Sheet>,
    )

    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      expected,
    )
  })

  it('takes its name from the labels provider', () => {
    render(
      <TuryProvider
        messages={{
          common: {
            progress: 'Progresso',
          },
        }}
      >
        <Sheet open>
          <Sheet.Footer progress={0.25}>Footer</Sheet.Footer>
        </Sheet>
      </TuryProvider>,
    )

    expect(
      screen.getByRole('progressbar', { name: 'Progresso' }),
    ).toBeInTheDocument()
  })
})

describe('Sheet close label', () => {
  it('names the close button from the labels provider', () => {
    render(
      <TuryProvider
        messages={{
          common: {
            close: 'Fechar',
          },
        }}
      >
        <Sheet open>
          <Sheet.Header closable>
            <Sheet.Header.Title>Filters</Sheet.Header.Title>
          </Sheet.Header>
        </Sheet>
      </TuryProvider>,
    )

    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument()
  })
})

describe('Sheet rail: wizard focus', () => {
  function Wizard() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)} type="button">
          Open
        </button>
        <Sheet onChange={setOpen} open={open} size="lg">
          <Sheet.Rail>
            <Stepper active={0} orientation="vertical">
              <Stepper.Step label="Company" />
              <Stepper.Step label="Review" />
            </Stepper>
          </Sheet.Rail>
          <Sheet.Body>
            <input aria-label="Company name" />
          </Sheet.Body>
        </Sheet>
      </>
    )
  }

  it('lands on the first field of the step, not on the stepper', async () => {
    render(<Wizard />)

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Company name' }),
      ).toHaveFocus(),
    )
  })
})

describe('Sheet rail: initial focus and groups', () => {
  function Settings() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)} type="button">
          Open
        </button>
        <Sheet onChange={setOpen} open={open} size="lg">
          <Sheet.Rail>
            <Sheet.Rail.Group label="Account">
              <Button block variant="ghost">
                My profile
              </Button>
              <Button block current variant="ghost">
                Billing
              </Button>
            </Sheet.Rail.Group>
          </Sheet.Rail>
          <Sheet.Body>Body</Sheet.Body>
        </Sheet>
      </>
    )
  }

  it('lands on the current rail item and labels the group', async () => {
    render(<Settings />)

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Billing' })).toHaveFocus(),
    )
    const group = screen.getByRole('group', { name: 'Account' })
    expect(group).toHaveClass('sheet-rail-group')
    expect(screen.getByTestId('sheet-rail-group-label')).toHaveClass(
      'sheet-rail-group-label',
    )
  })
})

describe('Sheet closing', () => {
  // jsdom runs no animation: one that never ends keeps the surface on screen
  // the way a browser does while it leaves.
  beforeEach(() => {
    Element.prototype.getAnimations = () => [
      {
        finished: new Promise(() => {}),
        pending: false,
      } as unknown as Animation,
    ]
  })

  afterEach(() => {
    Reflect.deleteProperty(Element.prototype, 'getAnimations')
  })

  it('leaves showing what it showed, on the side it opened', () => {
    const sheet = (open: boolean, title: string) => (
      <Sheet open={open} side={open ? 'right' : 'left'}>
        <Sheet.Header>
          <Sheet.Header.Title>{title}</Sheet.Header.Title>
        </Sheet.Header>
      </Sheet>
    )
    const { rerender } = render(sheet(true, 'New place'))

    rerender(sheet(false, 'Edit place'))

    const popup = screen.getByTestId('sheet-popup')
    expect(popup).toHaveTextContent('New place')
    expect(popup).toHaveAttribute('data-side', 'right')
  })
})

describe('Sheet over another surface', () => {
  function Stack({
    onInner,
    onOuter,
  }: {
    onInner: (open: boolean) => void
    onOuter: (open: boolean) => void
  }) {
    return (
      <Sheet onChange={onOuter} open variant="floating">
        <Sheet.Body>
          Outer
          <Sheet onChange={onInner} open variant="floating">
            <Sheet.Body>Inner</Sheet.Body>
          </Sheet>
        </Sheet.Body>
      </Sheet>
    )
  }

  it('closes only the one on top on an outside press and on Escape', async () => {
    const onInner = vi.fn()
    const onOuter = vi.fn()
    render(<Stack onInner={onInner} onOuter={onOuter} />)

    await userEvent.click(screen.getAllByTestId('sheet-backdrop')[1])
    expect(onInner).toHaveBeenCalledTimes(1)

    await userEvent.keyboard('{Escape}')
    expect(onInner).toHaveBeenCalledTimes(2)
    expect(onOuter).not.toHaveBeenCalled()
  })
})

describe('Sheet height', () => {
  it('runs the height of the screen as a floating panel only when asked', () => {
    const { rerender } = render(<Sheet open size="md" variant="floating" />)

    expect(screen.getByTestId('sheet-popup')).not.toHaveClass('bottom-4')

    rerender(<Sheet height="full" open size="md" variant="floating" />)

    expect(screen.getByTestId('sheet-popup')).toHaveClass(
      'top-4',
      'bottom-4',
      'translate-y-0',
      'w-[calc(100%-2rem)]',
    )
  })
})

describe('Sheet stacked', () => {
  type Panel = {
    onChange?: (open: boolean) => void
    open?: boolean
    side?: SheetProps['side']
    size?: SheetProps['size']
    stacked?: boolean
  }

  /** Each panel written inside the one before it. */
  function Nested({ panels }: { panels: Panel[] }) {
    const [panel, ...rest] = panels

    return panel === undefined ? null : (
      <Sheet open size="md" stacked variant="floating" {...panel}>
        <Sheet.Body>
          <Nested panels={rest} />
        </Sheet.Body>
      </Sheet>
    )
  }

  function popups() {
    return screen.getAllByTestId('sheet-popup')
  }

  function recesses() {
    return popups().map((popup) =>
      popup.style.getPropertyValue('--sheet-recess'),
    )
  }

  function dimming() {
    return screen
      .getAllByTestId('sheet-backdrop')
      .map((backdrop) => backdrop.classList.contains('bg-overlay'))
  }

  it('leaves a lone stacked sheet as it was', () => {
    render(<Nested panels={[{}]} />)

    expect(popups()[0]).not.toHaveAttribute('data-covered')
    expect(recesses()).toEqual([''])
    expect(dimming()).toEqual([true])
  })

  it('piles nothing without stacked', () => {
    render(<Nested panels={[{ stacked: false }, { stacked: false }]} />)

    expect(recesses()).toEqual(['', ''])
    expect(popups()[0]).not.toHaveAttribute('data-covered')
    expect(popups()[0]).not.toHaveClass('motion-reduce:transition-none')
    expect(dimming()).toEqual([true, true])
  })

  it('steps back one notch per sheet over it, dimming the page once', () => {
    const { rerender } = render(<Nested panels={[{}, { open: false }]} />)
    expect(recesses()).toEqual([''])

    rerender(<Nested panels={[{}, {}]} />)
    expect(recesses()).toEqual(['-3rem', ''])

    rerender(<Nested panels={[{}, {}, {}]} />)
    expect(recesses()).toEqual(['-6rem', '-3rem', ''])
    expect(popups()[0]).toHaveAttribute('data-covered')
    expect(popups()[0]).toHaveClass('motion-reduce:transition-none')
    expect(popups()[2]).not.toHaveAttribute('data-covered')
    expect(dimming()).toEqual([true, false, false])
  })

  it('piles three that mount already open', () => {
    render(<Nested panels={[{}, {}, {}]} />)

    expect(recesses()).toEqual(['-6rem', '-3rem', ''])
    expect(dimming()).toEqual([true, false, false])
  })

  it.each([
    // lg ends at 42rem, the md under it at 45, so the first one ends at 48.
    { expected: ['-16rem', '-13rem', ''], sizes: ['md', 'md', 'lg'] },
    // The lg stepped back to 45rem, so the first one ends at 48.
    { expected: ['-16rem', '-3rem', ''], sizes: ['md', 'lg', 'md'] },
    { expected: ['-6rem', '-3rem', ''], sizes: ['lg', 'md', 'sm'] },
    { expected: ['-3rem', ''], sizes: [undefined, undefined] },
  ] as {
    expected: string[]
    sizes: SheetProps['size'][]
  }[])('clears the widths of $sizes', ({ expected, sizes }) => {
    render(<Nested panels={sizes.map((size) => ({ size }))} />)

    expect(recesses()).toEqual(expected)
  })

  it('follows a sheet over it that changes width', () => {
    const { rerender } = render(<Nested panels={[{}, { size: 'md' }]} />)

    rerender(<Nested panels={[{}, { size: 'lg' }]} />)

    expect(recesses()).toEqual(['-13rem', ''])
  })

  it('steps to the other side from the left edge', () => {
    render(<Nested panels={[{ side: 'left' }, { side: 'left' }]} />)

    expect(recesses()).toEqual(['3rem', ''])
  })

  it.each([
    { panels: [{}, { side: 'left' }], what: 'another side' },
    {
      panels: [{ side: 'bottom' }, { side: 'bottom' }],
      what: 'top and bottom sheets',
    },
    { panels: [{}, { stacked: false }], what: 'one that is not stacked' },
    {
      panels: [{ stacked: false }, {}],
      what: 'over one that is not stacked',
    },
  ] as { panels: Panel[]; what: string }[])(
    'does not pile $what',
    ({ panels }) => {
      render(<Nested panels={panels} />)

      expect(recesses()).toEqual(['', ''])
      expect(dimming()).toEqual([true, true])
    },
  )

  it('starts a new pile over a sheet in the middle that is not stacked', () => {
    render(<Nested panels={[{}, { stacked: false }, {}, {}]} />)

    expect(recesses()).toEqual(['', '', '-3rem', ''])
    expect(dimming()).toEqual([true, true, true, false])
  })

  it('starts a new pile over a Modal in the middle', () => {
    render(
      <Sheet open stacked>
        <Sheet.Body>
          <Modal open>
            <Modal.Body>
              <Nested panels={[{}, {}]} />
            </Modal.Body>
          </Modal>
        </Sheet.Body>
      </Sheet>,
    )

    expect(recesses()).toEqual(['', '-3rem', ''])
    expect(dimming()).toEqual([true, true, false])
  })

  it('starts a new pile over a Confirm in the middle', () => {
    render(
      <Sheet open stacked>
        <Sheet.Body>
          <Confirm
            content={<Nested panels={[{}]} />}
            description="Unsaved"
            open
            title="Leave?"
          />
        </Sheet.Body>
      </Sheet>,
    )

    expect(recesses()).toEqual(['', ''])
    expect(dimming()).toEqual([true, true])
  })

  it('dims the page over one that has no scrim', () => {
    render(
      <Sheet modal={false} open stacked>
        <Sheet.Body>
          <Sheet open stacked />
        </Sheet.Body>
      </Sheet>,
    )

    expect(dimming()).toEqual([true])
  })

  function Records() {
    const [order, setOrder] = useState(false)
    const [customer, setCustomer] = useState(false)

    return (
      <>
        <button onClick={() => setOrder(true)} type="button">
          Open order
        </button>
        <Sheet onChange={setOrder} open={order} stacked>
          <Sheet.Header>
            <Sheet.Header.Title>Order</Sheet.Header.Title>
          </Sheet.Header>
          <Sheet.Body>
            <button onClick={() => setCustomer(true)} type="button">
              Open customer
            </button>
            <Sheet onChange={setCustomer} open={customer} stacked>
              <Sheet.Header closable>
                <Sheet.Header.Title>Customer</Sheet.Header.Title>
              </Sheet.Header>
            </Sheet>
          </Sheet.Body>
        </Sheet>
      </>
    )
  }

  it.each([
    {
      close: () => userEvent.keyboard('{Escape}'),
      how: 'Escape',
      returnsFocus: true,
    },
    {
      close: () => userEvent.click(screen.getAllByTestId('sheet-backdrop')[1]),
      how: 'a press on the scrim',
      returnsFocus: false,
    },
    {
      close: () =>
        userEvent.click(screen.getByRole('button', { name: 'Close' })),
      how: 'its close button',
      returnsFocus: true,
    },
  ])(
    'closes only the top one on $how, and focus goes back',
    async ({ close, returnsFocus }) => {
      render(<Records />)
      await userEvent.click(screen.getByRole('button', { name: 'Open order' }))
      await userEvent.click(
        screen.getByRole('button', { name: 'Open customer' }),
      )
      await screen.findByRole('dialog', { name: 'Customer' })
      expect(recesses()).toEqual(['-3rem', ''])

      await close()

      await waitFor(() => expect(popups()).toHaveLength(1))
      expect(recesses()).toEqual([''])
      expect(screen.getByRole('dialog', { name: 'Order' })).toBeVisible()
      // After a press Base UI returns focus only where focus({ preventScroll })
      // works, which jsdom does not have.
      if (returnsFocus) {
        await waitFor(() =>
          expect(
            screen.getByRole('button', { name: 'Open customer' }),
          ).toHaveFocus(),
        )
      }

      await userEvent.keyboard('{Escape}')
      await waitFor(() =>
        expect(
          screen.getByRole('button', { name: 'Open order' }),
        ).toHaveFocus(),
      )
    },
  )

  describe('while one closes', () => {
    beforeEach(() => {
      Element.prototype.getAnimations = () => [
        {
          finished: new Promise(() => {}),
          pending: false,
        } as unknown as Animation,
      ]
    })

    afterEach(() => {
      Reflect.deleteProperty(Element.prototype, 'getAnimations')
    })

    it('stops counting at once, and leaves looking as it did', () => {
      const { rerender } = render(<Nested panels={[{}, {}]} />)

      rerender(<Nested panels={[{}, { open: false }]} />)

      const [below, leaving] = popups()
      expect(leaving).toHaveAttribute('data-closed')
      expect(below).not.toHaveAttribute('data-covered')
      expect(recesses()).toEqual(['', ''])
      expect(dimming()).toEqual([true, false])
    })

    it('takes the ones inside it along when the middle one closes', () => {
      const { rerender } = render(<Nested panels={[{}, {}, {}]} />)

      rerender(<Nested panels={[{}, { open: false }, {}]} />)

      const [below, middle, top] = popups()
      expect(below).not.toHaveAttribute('data-covered')
      expect(middle).toHaveAttribute('data-closed')
      expect(top).toHaveAttribute('data-closed')
      expect(recesses()).toEqual(['', '-3rem', ''])
      expect(dimming()).toEqual([true, false, false])
    })
  })

  describe('in a Sheet.Stack', () => {
    function Siblings({ panels }: { panels: Record<string, Panel> }) {
      return (
        <Sheet.Stack>
          {Object.entries(panels).map(([name, panel]) => (
            <Sheet key={name} open size="md" stacked {...panel}>
              <Sheet.Header>
                <Sheet.Header.Title>{name}</Sheet.Header.Title>
              </Sheet.Header>
            </Sheet>
          ))}
        </Sheet.Stack>
      )
    }

    function recessOf(name: string) {
      return screen
        .getByText(name)
        .closest<HTMLElement>('[data-testid="sheet-popup"]')
        ?.style.getPropertyValue('--sheet-recess')
    }

    it('piles side by side sheets in the order they open', () => {
      const { rerender } = render(
        <Siblings panels={{ one: { open: false }, two: {} }} />,
      )

      rerender(<Siblings panels={{ one: {}, two: {} }} />)

      expect(recessOf('one')).toBe('')
      expect(recessOf('two')).toBe('-3rem')
    })

    it('keeps the others piled when the middle one closes', async () => {
      const { rerender } = render(
        <Siblings panels={{ one: {}, two: { size: 'lg' }, three: {} }} />,
      )
      expect(recessOf('one')).toBe('-16rem')

      rerender(
        <Siblings
          panels={{ one: {}, two: { open: false, size: 'lg' }, three: {} }}
        />,
      )

      await waitFor(() => expect(popups()).toHaveLength(2))
      expect(recesses()).toEqual(['-3rem', ''])
      expect(dimming()).toEqual([true, false])
    })

    it('goes over a sheet nested in the one that opened before', () => {
      const tree = (open: boolean) => (
        <Sheet.Stack>
          <Nested panels={[{}, {}]} />
          <Sheet open={open} size="md" stacked>
            <Sheet.Body>shell</Sheet.Body>
          </Sheet>
        </Sheet.Stack>
      )
      const { rerender } = render(tree(false))

      rerender(tree(true))

      expect(recessOf('shell')).toBe('')
      expect(recesses()).toEqual(['-6rem', '-3rem', ''])
    })

    it('answers Escape and an outside press only at the top', async () => {
      const onOne = vi.fn()
      const onTwo = vi.fn()
      render(
        <Siblings
          panels={{ one: { onChange: onOne }, two: { onChange: onTwo } }}
        />,
      )

      await userEvent.keyboard('{Escape}')
      expect(onTwo).toHaveBeenCalledWith(false)

      await userEvent.click(screen.getAllByTestId('sheet-backdrop')[1])
      expect(onTwo).toHaveBeenCalledTimes(2)
      expect(onOne).not.toHaveBeenCalled()
    })
  })
})

describe('Sheet.Tabs', () => {
  function Plan({ empty = false }: { empty?: boolean }) {
    return empty ? null : (
      <Tabs defaultValue="overview">
        <Sheet.Tabs>
          <Tabs.List ariaLabel="Plan">
            <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
            <Tabs.Trigger value="invoices">Invoices</Tabs.Trigger>
          </Tabs.List>
        </Sheet.Tabs>
        <Tabs.Content value="overview">Your plan</Tabs.Content>
        <Tabs.Content value="invoices">What was charged</Tabs.Content>
      </Tabs>
    )
  }

  function Settings({ empty }: { empty?: boolean }) {
    return (
      <Sheet open>
        <Sheet.Header bordered closable>
          <Sheet.Header.Title>Plan and billing</Sheet.Header.Title>
        </Sheet.Header>
        <Sheet.Body>
          <Plan empty={empty} />
        </Sheet.Body>
      </Sheet>
    )
  }

  it('holds the tabs out of what scrolls, with the panels still in it', () => {
    render(<Settings />)

    const scrolls = screen.getByTestId('sheet-body')

    expect(scrolls).not.toContainElement(screen.getByRole('tablist'))
    expect(scrolls).toContainElement(
      screen.getByRole('tabpanel', {
        name: 'Overview',
      }),
    )
  })

  it('keeps them the tabs of their panels, by click and by keyboard', async () => {
    const user = userEvent.setup()
    render(<Settings />)

    await user.click(
      screen.getByRole('tab', {
        name: 'Invoices',
      }),
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('What was charged')

    await user.keyboard('{ArrowLeft}{Enter}')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Your plan')
  })

  it('opens the next panel at its top, wherever the last one was left', async () => {
    const user = userEvent.setup()
    render(<Settings />)

    const scrolls = screen.getByTestId('sheet-body')
    scrolls.scrollTop = 400

    await user.click(
      screen.getByRole('tab', {
        name: 'Invoices',
      }),
    )

    await waitFor(() => expect(scrolls.scrollTop).toBe(0))
  })

  it('gives the header’s row back when what had the tabs leaves', () => {
    const { rerender } = render(<Settings />)

    expect(screen.getByTestId('sheet-tabs')).toBeInTheDocument()

    rerender(<Settings empty />)

    expect(screen.queryByTestId('sheet-tabs')).not.toBeInTheDocument()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
  })

  it('stays where it was written with no header to hold it', () => {
    render(
      <Sheet open>
        <Sheet.Body>
          <Plan />
        </Sheet.Body>
      </Sheet>,
    )

    expect(screen.getByTestId('sheet-body')).toContainElement(
      screen.getByRole('tablist'),
    )
  })
})
