import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { Button } from '@/components/button'
import { Stepper } from '@/components/stepper'
import { Tabs } from '@/components/tabs'
import { TuryProvider } from '@/components/tury-provider'

import { Modal } from './modal'

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(
      <Modal open={false}>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  it('stays closed when no open state is given', () => {
    render(
      <Modal>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows its content in a dialog while open', () => {
    render(
      <Modal open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getByRole('dialog')).toHaveTextContent('Body')
  })

  it('names and describes the dialog from the header', () => {
    render(
      <Modal open>
        <Modal.Header>
          <Modal.Header.Title>Edit profile</Modal.Header.Title>
          <Modal.Header.Description>Update your info</Modal.Header.Description>
        </Modal.Header>
      </Modal>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Edit profile' })
    expect(dialog).toHaveAccessibleDescription('Update your info')
  })

  it('delivers false when the user presses Escape', async () => {
    const onChange = vi.fn()
    render(
      <Modal onChange={onChange} open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    await userEvent.keyboard('{Escape}')

    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('delivers false when the user clicks the backdrop', async () => {
    const onChange = vi.fn()
    render(
      <Modal onChange={onChange} open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    await userEvent.click(screen.getByTestId('modal-backdrop'))

    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('does not close when the click lands inside the popup', async () => {
    const onChange = vi.fn()
    render(
      <Modal onChange={onChange} open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    await userEvent.click(screen.getByText('Body'))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

describe('Modal.Header', () => {
  it('offers a close button that delivers false when closable', async () => {
    const onChange = vi.fn()
    render(
      <Modal onChange={onChange} open>
        <Modal.Header closable>
          <Modal.Header.Title>Edit profile</Modal.Header.Title>
        </Modal.Header>
      </Modal>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onChange).toHaveBeenCalledWith(false)
  })

  it('offers no close button by default', () => {
    render(
      <Modal open>
        <Modal.Header>
          <Modal.Header.Title>Edit profile</Modal.Header.Title>
        </Modal.Header>
      </Modal>,
    )

    expect(
      screen.queryByRole('button', { name: 'Close' }),
    ).not.toBeInTheDocument()
  })
})

describe.each([true, false, undefined])('Modal bordered %s', (bordered) => {
  it('keeps the header, body and footer content readable', () => {
    render(
      <Modal open>
        <Modal.Header bordered={bordered} closable>
          <Modal.Header.Title>Edit profile</Modal.Header.Title>
          <Modal.Header.Description>Update your info</Modal.Header.Description>
        </Modal.Header>
        <Modal.Body>Body</Modal.Body>
        <Modal.Footer bordered={bordered}>Footer</Modal.Footer>
      </Modal>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Edit profile' })
    expect(dialog).toHaveTextContent('Update your info')
    expect(dialog).toHaveTextContent('Body')
    expect(dialog).toHaveTextContent('Footer')
    expect(screen.getByRole('button', { name: 'Close' })).toBeEnabled()
  })
})

describe.each(['sm', 'md', 'lg', 'xl', '2xl', 'full'] as const)(
  'Modal size %s',
  (size) => {
    it('still opens a dialog holding its content', () => {
      render(
        <Modal open size={size}>
          <Modal.Body>Body</Modal.Body>
        </Modal>,
      )

      expect(screen.getByRole('dialog')).toHaveTextContent('Body')
    })
  },
)

describe('Modal inside a provider that names a portal container', () => {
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
        <Modal open>
          <Modal.Body>Body</Modal.Body>
        </Modal>
      </TuryProvider>,
    )

    expect(container).toContainElement(screen.getByRole('dialog'))
  })

  it('leaves the dialog on the body when no container is named', () => {
    render(
      <TuryProvider>
        <Modal open>
          <Modal.Body>Body</Modal.Body>
        </Modal>
      </TuryProvider>,
    )

    expect(container).not.toContainElement(screen.getByRole('dialog'))
  })
})

describe('Modal scrim', () => {
  it('dims the page with the shared overlay token, blurred', () => {
    render(
      <Modal open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    const backdrop = screen.getByTestId('modal-backdrop')
    expect(backdrop).toHaveClass('bg-overlay', 'backdrop-blur-overlay')
    expect(backdrop.className).not.toMatch(/bg-black/)
  })
})

describe('the overlay token every scrim paints with', () => {
  // Read from disk, not imported: vitest hands a stylesheet import back empty.
  // The built-in is named through a variable because this program is typed
  // for the browser and does not load node's types.
  const nodeFs = 'node:fs'
  let stylesheet = ''

  beforeAll(async () => {
    const fs: { readFileSync(path: string, encoding: 'utf8'): string } =
      await import(/* @vite-ignore */ nodeFs)
    stylesheet = fs.readFileSync(
      new URL('../../index.css', `file://${expect.getState().testPath}`)
        .pathname,
      'utf8',
    )
  })

  function block(selector: string) {
    const start = stylesheet.indexOf(`${selector} {`)
    expect(start).toBeGreaterThanOrEqual(0)

    return stylesheet.slice(start, stylesheet.indexOf('\n}', start))
  }

  function alpha(declarations: string) {
    const match = declarations.match(/--overlay:\s*oklch\(0 0 0 \/ (\d+)%\)/)
    expect(match).not.toBeNull()

    return Number(match?.[1])
  }

  it('is declared for the light scheme with its blur', () => {
    const light = block(':root')

    expect(alpha(light)).toBe(50)
    expect(light).toMatch(/--overlay-blur:\s*8px;/)
  })

  it('is darker in the dark scheme, where a black veil barely shows', () => {
    expect(alpha(block('.dark'))).toBe(70)
    expect(alpha(block('.dark'))).toBeGreaterThan(alpha(block(':root')))
  })

  it('is mapped into the theme as bg-overlay and backdrop-blur-overlay', () => {
    const theme = block('@theme inline')

    expect(theme).toMatch(/--color-overlay:\s*var\(--overlay\);/)
    expect(theme).toMatch(/--blur-overlay:\s*var\(--overlay-blur\);/)
  })
})

describe('Modal axes', () => {
  it('publishes its default size on the popup for a theme to select', () => {
    render(
      <Modal open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getByTestId('modal-popup')).toHaveAttribute('data-size', 'md')
  })

  it('publishes the size it was given', () => {
    render(
      <Modal open size="full">
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getByTestId('modal-popup')).toHaveAttribute(
      'data-size',
      'full',
    )
  })
})

describe('Modal height', () => {
  it('publishes auto when no height is given', () => {
    render(
      <Modal open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getByTestId('modal-popup')).toHaveAttribute(
      'data-height',
      'auto',
    )
  })

  it.each(['tall', 'full'] as const)('publishes height %s', (height) => {
    render(
      <Modal height={height} open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getByTestId('modal-popup')).toHaveAttribute(
      'data-height',
      height,
    )
    expect(screen.getByRole('dialog')).toHaveTextContent('Body')
  })

  it.each([
    [undefined, 'max-h-[min(90vh,calc(100%-2rem))]'],
    ['tall', 'h-[min(85vh,calc(100%-2rem))]'],
    ['full', 'h-[min(calc(100dvh-2rem),calc(100%-2rem))]'],
  ] as const)(
    'caps height %s by the viewport and by its container too',
    (height, cap) => {
      render(
        <Modal height={height} open>
          <Modal.Body>Body</Modal.Body>
        </Modal>,
      )

      expect(screen.getByTestId('modal-popup')).toHaveClass(cap)
    },
  )

  it('lets a full-screen size fill its container, never past it', () => {
    render(
      <Modal open size="full">
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getByTestId('modal-popup')).toHaveClass(
      'h-[min(100dvh,100%)]',
      'max-h-[min(100dvh,100%)]',
    )
  })

  it('keeps header and footer from shrinking, so only the body scrolls', () => {
    render(
      <Modal height="tall" open>
        <Modal.Header>
          <Modal.Header.Title>Terms</Modal.Header.Title>
        </Modal.Header>
        <Modal.Body>Body</Modal.Body>
        <Modal.Footer>Footer</Modal.Footer>
      </Modal>,
    )

    expect(screen.getByTestId('modal-header')).toHaveClass('shrink-0')
    expect(screen.getByTestId('modal-footer')).toHaveClass('shrink-0')
    expect(screen.getByTestId('modal-body')).toHaveClass(
      'min-h-0',
      'overflow-auto',
    )
  })
})

describe('Modal.Rail', () => {
  function RailModal({ side }: { side?: 'start' | 'end' }) {
    return (
      <Modal open size="2xl">
        <Modal.Header>
          <Modal.Header.Title>New client</Modal.Header.Title>
        </Modal.Header>
        <Modal.Rail side={side} title="Steps">
          <p>Rail content</p>
        </Modal.Rail>
        <Modal.Body>Body</Modal.Body>
        <Modal.Footer>Footer</Modal.Footer>
      </Modal>
    )
  }

  it('lays the rail beside a pane holding the other parts in order', () => {
    render(<RailModal />)

    const layout = screen.getByTestId('modal-layout')
    const pane = screen.getByTestId('modal-pane')
    const rail = screen.getByTestId('modal-rail')
    expect(layout.children).toHaveLength(2)
    expect(layout.firstElementChild).toBe(rail)
    expect(rail).toHaveTextContent('Rail content')
    expect(
      [...pane.children].map((child) => child.getAttribute('data-testid')),
    ).toEqual(['modal-header', 'modal-body', 'modal-footer'])
    expect(screen.getByRole('dialog', { name: 'New client' })).toBeVisible()
  })

  it('shows its title and publishes the start side by default', () => {
    render(<RailModal />)

    expect(screen.getByTestId('modal-rail-title')).toHaveTextContent('Steps')
    expect(screen.getByTestId('modal-rail')).toHaveAttribute(
      'data-side',
      'start',
    )
  })

  it('follows the pane in the DOM on the end side', () => {
    render(<RailModal side="end" />)

    const rail = screen.getByTestId('modal-rail')
    expect(rail).toHaveAttribute('data-side', 'end')
    expect(screen.getByTestId('modal-layout').lastElementChild).toBe(rail)
  })

  it('renders no title row when none is given', () => {
    render(
      <Modal open>
        <Modal.Rail>
          <p>Rail content</p>
        </Modal.Rail>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.queryByTestId('modal-rail-title')).not.toBeInTheDocument()
  })

  it('leaves the children in place when there is no rail', () => {
    render(
      <Modal open>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.queryByTestId('modal-layout')).not.toBeInTheDocument()
    expect(screen.getByTestId('modal-popup')).toContainElement(
      screen.getByTestId('modal-body'),
    )
    expect(screen.getByTestId('modal-body').parentElement).toBe(
      screen.getByTestId('modal-popup'),
    )
  })
})

describe('Modal.Footer progress', () => {
  it('draws no bar without progress', () => {
    render(
      <Modal open>
        <Modal.Footer>Footer</Modal.Footer>
      </Modal>,
    )

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('is a named progressbar valued as a percentage', () => {
    render(
      <Modal open>
        <Modal.Footer bordered progress={2 / 3}>
          Footer
        </Modal.Footer>
      </Modal>,
    )

    const bar = screen.getByRole('progressbar', { name: 'Progress' })
    expect(bar).toHaveAttribute('aria-valuenow', '67')
    expect(screen.getByTestId('modal-footer')).toContainElement(bar)
    expect(bar).toHaveClass('modal-footer-progress')
  })

  it('sets the indicator width to the fraction', () => {
    render(
      <Modal open>
        <Modal.Footer progress={0.5}>Footer</Modal.Footer>
      </Modal>,
    )

    expect(
      screen.getByTestId('modal-footer-progress-indicator').style.width,
    ).toBe('50%')
  })

  it.each([
    [-0.5, '0'],
    [1.5, '100'],
  ])('clamps %s to %s', (progress, expected) => {
    render(
      <Modal open>
        <Modal.Footer progress={progress}>Footer</Modal.Footer>
      </Modal>,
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
        <Modal open>
          <Modal.Footer progress={0.25}>Footer</Modal.Footer>
        </Modal>
      </TuryProvider>,
    )

    expect(
      screen.getByRole('progressbar', { name: 'Progresso' }),
    ).toBeInTheDocument()
  })
})

describe('Modal close label', () => {
  it('names the close button from the labels provider', () => {
    render(
      <TuryProvider
        messages={{
          common: {
            close: 'Fechar',
          },
        }}
      >
        <Modal open>
          <Modal.Header closable>
            <Modal.Header.Title>Edit profile</Modal.Header.Title>
          </Modal.Header>
        </Modal>
      </TuryProvider>,
    )

    expect(screen.getByRole('button', { name: 'Fechar' })).toBeInTheDocument()
  })
})

describe('Modal initial focus with a rail', () => {
  function Settings({
    current,
    withRail = true,
  }: {
    current?: 'profile' | 'billing'
    withRail?: boolean
  }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)} type="button">
          Open
        </button>
        <Modal onChange={setOpen} open={open} size="2xl">
          {withRail ? (
            <Modal.Rail>
              <Modal.Rail.Group label="Account">
                <Button block current={current === 'profile'} variant="ghost">
                  My profile
                </Button>
                <Button block current={current === 'billing'} variant="ghost">
                  Billing
                </Button>
              </Modal.Rail.Group>
            </Modal.Rail>
          ) : null}
          <Modal.Header>
            <Modal.Header.Title>Settings</Modal.Header.Title>
          </Modal.Header>
          <Modal.Body>
            <input aria-label="Name" />
          </Modal.Body>
        </Modal>
      </>
    )
  }

  it('lands on the current rail item, not the first one', async () => {
    render(<Settings current="billing" />)

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Billing' })).toHaveFocus(),
    )
  })

  it('lands in the body when no rail item is current', async () => {
    render(<Settings />)

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus(),
    )
    expect(screen.getByRole('button', { name: 'My profile' })).not.toHaveFocus()
  })

  it('keeps the default, the first tabbable, without a rail', async () => {
    render(<Settings withRail={false} />)

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus(),
    )
  })
})

describe('Modal initial focus with a wizard rail', () => {
  function Wizard() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <button onClick={() => setOpen(true)} type="button">
          Open
        </button>
        <Modal onChange={setOpen} open={open} size="2xl">
          <Modal.Rail>
            <Stepper active={1} allowNextStepsSelect orientation="vertical">
              <Stepper.Step label="Company" />
              <Stepper.Step label="Contact" />
              <Stepper.Step label="Review" />
            </Stepper>
          </Modal.Rail>
          <Modal.Header>
            <Modal.Header.Title>New client</Modal.Header.Title>
          </Modal.Header>
          <Modal.Body>
            <input aria-label="Contact name" />
          </Modal.Body>
        </Modal>
      </>
    )
  }

  it('lands on the first field of the step, not on the stepper', async () => {
    render(<Wizard />)

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Contact name' }),
      ).toHaveFocus(),
    )
    expect(screen.getByRole('button', { name: /Contact/ })).not.toHaveFocus()
  })
})

describe('Modal with a misplaced rail', () => {
  it('says so when a second rail is given, and draws only the first', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(
      <Modal open>
        <Modal.Rail title="First">
          <p>One</p>
        </Modal.Rail>
        <Modal.Rail title="Second">
          <p>Two</p>
        </Modal.Rail>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.getAllByTestId('modal-rail')).toHaveLength(1)
    expect(screen.queryByText('Two')).not.toBeInTheDocument()
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('more than one Modal.Rail'),
    )
    error.mockRestore()
  })

  it('says so when the rail sits inside a Fragment', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    // A block written once and dropped in, the way a shared wizard head is.
    const head = (
      <>
        <Modal.Rail title="Wrapped">
          <p>Rail</p>
        </Modal.Rail>
        <Modal.Header>
          <Modal.Header.Title>Wrapped</Modal.Header.Title>
        </Modal.Header>
      </>
    )
    render(
      <Modal open>
        {head}
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    expect(screen.queryByTestId('modal-layout')).not.toBeInTheDocument()
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining('inside a Fragment'),
    )
    error.mockRestore()
  })
})

describe('Modal.Rail.Group', () => {
  it('is a group named by its visible label, with its own slots', () => {
    render(
      <Modal open size="2xl">
        <Modal.Rail>
          <Modal.Rail.Group label="Account">
            <Button block variant="ghost">
              My profile
            </Button>
          </Modal.Rail.Group>
          <Modal.Rail.Group label="Workspace">
            <Button block variant="ghost">
              Members
            </Button>
          </Modal.Rail.Group>
        </Modal.Rail>
        <Modal.Body>Body</Modal.Body>
      </Modal>,
    )

    const account = screen.getByRole('group', { name: 'Account' })
    expect(account).toHaveClass('modal-rail-group')
    expect(account).toContainElement(
      screen.getByRole('button', { name: 'My profile' }),
    )
    expect(screen.getByRole('group', { name: 'Workspace' })).toBeInTheDocument()
    expect(screen.getAllByTestId('modal-rail-group-label')[0]).toHaveClass(
      'modal-rail-group-label',
    )
    expect(screen.getByTestId('modal-rail')).toContainElement(account)
  })
})

describe('Modal closing', () => {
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

  function step(open: boolean, title: string, size: 'sm' | 'lg') {
    return (
      <Modal open={open} size={size}>
        <Modal.Header>
          <Modal.Header.Title>{title}</Modal.Header.Title>
        </Modal.Header>
        <Modal.Body>{title} body</Modal.Body>
      </Modal>
    )
  }

  it('leaves showing what it showed, not what the state turned into', () => {
    const { rerender } = render(step(true, 'Enter the code', 'lg'))

    rerender(step(false, 'New phone', 'sm'))

    const popup = screen.getByTestId('modal-popup')
    expect(popup).toHaveAttribute('data-closed')
    expect(popup).toHaveTextContent('Enter the code')
    expect(popup).not.toHaveTextContent('New phone')
    expect(popup).toHaveAttribute('data-size', 'lg')
  })

  it('reads the live content again when it reopens', () => {
    const { rerender } = render(step(true, 'Enter the code', 'lg'))

    rerender(step(false, 'New phone', 'sm'))
    rerender(step(true, 'New phone', 'sm'))

    expect(screen.getByTestId('modal-popup')).toHaveTextContent('New phone')
  })
})

describe('Modal over another', () => {
  it('closes only the one on top on an outside press', async () => {
    const onOuter = vi.fn()
    const onInner = vi.fn()
    render(
      <Modal onChange={onOuter} open>
        <Modal.Body>
          Outer
          <Modal onChange={onInner} open>
            <Modal.Body>Inner</Modal.Body>
          </Modal>
        </Modal.Body>
      </Modal>,
    )

    const backdrops = screen.getAllByTestId('modal-backdrop')
    expect(backdrops).toHaveLength(2)

    await userEvent.click(backdrops[1])

    expect(onInner).toHaveBeenCalledWith(false)
    expect(onOuter).not.toHaveBeenCalled()
  })
})

describe('Modal.Tabs', () => {
  function Plan({ empty = false }: { empty?: boolean }) {
    return empty ? null : (
      <Tabs defaultValue="overview">
        <Modal.Tabs>
          <Tabs.List ariaLabel="Plan">
            <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
            <Tabs.Trigger value="invoices">Invoices</Tabs.Trigger>
          </Tabs.List>
        </Modal.Tabs>
        <Tabs.Content value="overview">Your plan</Tabs.Content>
        <Tabs.Content value="invoices">What was charged</Tabs.Content>
      </Tabs>
    )
  }

  function Settings({ empty }: { empty?: boolean }) {
    return (
      <Modal open>
        <Modal.Header bordered closable>
          <Modal.Header.Title>Plan and billing</Modal.Header.Title>
        </Modal.Header>
        <Modal.Body>
          <Plan empty={empty} />
        </Modal.Body>
      </Modal>
    )
  }

  it('holds the tabs out of what scrolls, with the panels still in it', () => {
    render(<Settings />)

    const scrolls = screen.getByTestId('modal-body')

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

    const scrolls = screen.getByTestId('modal-body')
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

    expect(screen.getByTestId('modal-tabs')).toBeInTheDocument()

    rerender(<Settings empty />)

    expect(screen.queryByTestId('modal-tabs')).not.toBeInTheDocument()
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
  })

  it('stays where it was written with no header to hold it', () => {
    render(
      <Modal open>
        <Modal.Body>
          <Plan />
        </Modal.Body>
      </Modal>,
    )

    expect(screen.getByTestId('modal-body')).toContainElement(
      screen.getByRole('tablist'),
    )
  })
})

describe('Modal parts outside a dialog', () => {
  it('draw in place, with no row to move the tabs to', () => {
    const { container, unmount } = render(
      <>
        <Modal.Header>Plan and billing</Modal.Header>
        <Tabs defaultValue="overview">
          <Modal.Tabs>
            <Tabs.List ariaLabel="Plan">
              <Tabs.Trigger value="overview">Overview</Tabs.Trigger>
            </Tabs.List>
          </Modal.Tabs>
          <Tabs.Content value="overview">Your plan</Tabs.Content>
        </Tabs>
      </>,
    )

    expect(screen.queryByTestId('modal-tabs')).not.toBeInTheDocument()
    expect(screen.getByTestId('modal-header')).not.toContainElement(
      screen.getByRole('tablist'),
    )
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Your plan')

    unmount()
    expect(container).toBeEmptyDOMElement()
  })
})
