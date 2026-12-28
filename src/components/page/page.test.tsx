import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Page } from './page'

describe('Page', () => {
  it('stacks the header, the toolbar and the content it is given', () => {
    render(
      <Page>
        <Page.Header title="Orders" />
        <Page.Toolbar>filters</Page.Toolbar>
        <Page.Content>the table</Page.Content>
      </Page>,
    )

    expect(screen.getByTestId('page-root')).toBeInTheDocument()
    expect(screen.getByTestId('page-toolbar')).toHaveTextContent('filters')
    expect(screen.getByTestId('page-content')).toHaveTextContent('the table')
  })

  it('renders no main landmark of its own', () => {
    render(
      <main>
        <Page>
          <Page.Header title="Orders" />
        </Page>
      </main>,
    )

    // Layout.Main is already the landmark; a page inside it is a section of
    // that main, and a second <main> is one landmark too many.
    expect(screen.getAllByRole('main')).toHaveLength(1)
  })
})

describe('Page anchors', () => {
  it('lets an in-page link land on the header, the toolbar and each content block', () => {
    render(
      <Page>
        <Page.Header id="top" title="Orders" />
        <Page.Toolbar id="filters">Filters</Page.Toolbar>
        <Page.Content id="summary">Summary</Page.Content>
        <Page.Content id="activity">Activity</Page.Content>
      </Page>,
    )

    expect(document.getElementById('top')).toBe(
      screen.getByTestId('page-header'),
    )
    expect(document.getElementById('filters')).toBe(
      screen.getByTestId('page-toolbar'),
    )
    expect(document.getElementById('summary')).toHaveTextContent('Summary')
    expect(document.getElementById('activity')).toHaveTextContent('Activity')
  })

  it('renders no id on a part that was not given one', () => {
    render(
      <Page>
        <Page.Header title="Orders" />
        <Page.Toolbar>Filters</Page.Toolbar>
        <Page.Content>Summary</Page.Content>
      </Page>,
    )

    expect(screen.getByTestId('page-header')).not.toHaveAttribute('id')
    expect(screen.getByTestId('page-toolbar')).not.toHaveAttribute('id')
    expect(screen.getByTestId('page-content')).not.toHaveAttribute('id')
  })
})

describe('Page.Header', () => {
  it('names the page as its heading', () => {
    render(<Page.Header title="Orders" />)

    expect(screen.getByRole('heading', { name: 'Orders' })).toBeInTheDocument()
  })

  it('carries the description, the icon and the action it is given', () => {
    render(
      <Page.Header
        action={<button type="button">New order</button>}
        description="Every order, across every channel."
        icon={<span data-testid="mark">•</span>}
        title="Orders"
      />,
    )

    expect(
      screen.getByText('Every order, across every channel.'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('mark')).toBeInTheDocument()
    expect(
      within(screen.getByTestId('page-header-action')).getByRole('button', {
        name: 'New order',
      }),
    ).toBeEnabled()
  })

  it('renders a media as-is before the title, with no tinted square', () => {
    const { container } = render(
      <Page.Header
        media={<span data-testid="avatar">AS</span>}
        title="Ana Souza"
      />,
    )

    const media = container.querySelector('[data-slot="page-header-media"]')
    expect(media).toHaveClass('page-header-media', 'shrink-0')
    expect(media).not.toHaveClass('bg-muted', 'rounded-lg', 'size-10')
    expect(media).toContainElement(screen.getByTestId('avatar'))
    expect(
      container.querySelector('[data-slot="page-header-icon"]'),
    ).not.toBeInTheDocument()
    // The media comes before the heading.
    expect(
      media?.compareDocumentPosition(
        screen.getByRole('heading', { name: 'Ana Souza' }),
      ),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('refuses an icon and a media together, in the type', () => {
    // @ts-expect-error — `icon` and `media` are one or the other.
    const header = <Page.Header icon={<span />} media={<span />} title="x" />

    expect(header).toBeTruthy()
  })

  it('holds block content in the description without a paragraph', () => {
    render(
      <Page.Header
        description={
          <div data-testid="facts">
            <span>4.8</span>
            <span>1.2 km</span>
          </div>
        }
        title="Forno"
      />,
    )

    const description = screen.getByTestId('page-header-description')
    expect(description.tagName).toBe('DIV')
    expect(description).toHaveClass('page-header-description')
    expect(description).toContainElement(screen.getByTestId('facts'))
  })

  it('leaves out what it was not given', () => {
    render(<Page.Header title="Orders" />)

    expect(screen.queryByTestId('page-header-action')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('renders the trail, and the last step as the current page', () => {
    render(
      <Page.Header
        breadcrumbs={[
          { href: '/orders', label: 'Orders' },
          { label: 'Order #1042' },
        ]}
        title="Order #1042"
      />,
    )

    const trail = screen.getByRole('navigation')

    // The last step is where the reader already is: a link to here is a
    // control that does nothing, and assistive tech announces it as one.
    expect(within(trail).getByRole('link', { name: 'Orders' })).toHaveAttribute(
      'href',
      '/orders',
    )
    expect(
      within(trail).queryByRole('link', { name: 'Order #1042' }),
    ).not.toBeInTheDocument()
  })

  it('puts one separator between every two crumbs, never inside one', () => {
    render(
      <Page.Header
        breadcrumbs={[
          {
            href: '/operations',
            label: 'Operations',
          },
          {
            // No link, and not the last: it used to lose the separator after it.
            label: 'Sales',
          },
          {
            label: 'Orders',
          },
        ]}
        title="Orders"
      />,
    )

    // A separator is an <li> of its own. Inside an item's <li> it is invalid
    // HTML, which React reported on every render of every page with a trail.
    expect(document.querySelectorAll('li li')).toHaveLength(0)
    expect(screen.getAllByTestId('breadcrumb-separator')).toHaveLength(2)
    expect(screen.getAllByTestId('breadcrumb-item')).toHaveLength(3)
  })

  it('renders no trail for an empty list', () => {
    render(<Page.Header breadcrumbs={[]} title="Dashboard" />)

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('lets the action wrap under the title instead of squeezing it', () => {
    render(
      <Page.Header
        action={<button type="button">New order</button>}
        description="Every order, across every channel."
        title="Orders"
      />,
    )

    const row = screen.getByTestId('page-header-main')
    const identity = screen.getByTestId('page-header-identity')

    // The row wraps; the title block keeps a 16rem basis and grows, so the
    // action leaves the line before the title gets narrower than that.
    expect(row.className).toContain('flex-wrap')
    expect(identity.className).toContain('basis-64')
    expect(identity.className).toContain('grow')
    expect(identity.className).toContain('min-w-0')
    // The action never shrinks, so it is the one that moves.
    expect(screen.getByTestId('page-header-action').className).toContain(
      'shrink-0',
    )
    expect(row.firstElementChild).toBe(identity)
  })
})

describe('Page width', () => {
  it('takes the whole width by default, and says so', () => {
    render(<Page>body</Page>)

    const root = screen.getByTestId('page-root')

    expect(root).toHaveAttribute('data-width', 'full')
    expect(root.className).not.toContain('max-w-')
    expect(root.className).not.toContain('mx-auto')
  })

  it.each([
    ['form', 'max-w-xl'],
    ['detail', 'max-w-2xl'],
    ['collection', 'max-w-3xl'],
    ['wide', 'max-w-4xl'],
  ] as const)('narrows a %s page to %s and centres it', (width, utility) => {
    render(<Page width={width}>body</Page>)

    const root = screen.getByTestId('page-root')

    expect(root).toHaveAttribute('data-width', width)
    expect(root.className).toContain(utility)
    expect(root.className).toContain('mx-auto')
    expect(root.className).toContain('w-full')
  })
})

describe('Page.Header eyebrow and badge', () => {
  it('writes the eyebrow above the title, outside the heading', () => {
    render(<Page.Header eyebrow="Step 2 of 4" title="Plan" />)

    const eyebrow = screen.getByTestId('page-header-eyebrow')
    const heading = screen.getByRole('heading', { name: 'Plan' })

    expect(eyebrow).toHaveTextContent('Step 2 of 4')
    expect(eyebrow.className).toContain('text-muted-foreground')
    expect(heading).not.toContainElement(eyebrow)
    expect(
      eyebrow.compareDocumentPosition(heading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('puts the badge right after the title, outside its name', () => {
    render(
      <Page.Header
        badge={<span data-testid="status">Premium</span>}
        title="Affiliates"
      />,
    )

    const heading = screen.getByRole('heading', { name: 'Affiliates' })
    const badge = screen.getByTestId('page-header-badge')

    expect(heading.nextElementSibling).toBe(badge)
    expect(badge).toContainElement(screen.getByTestId('status'))
    expect(badge.className).toContain('shrink-0')
  })

  it('leaves both out when not given', () => {
    render(<Page.Header title="Orders" />)

    expect(screen.queryByTestId('page-header-eyebrow')).not.toBeInTheDocument()
    expect(screen.queryByTestId('page-header-badge')).not.toBeInTheDocument()
    expect(screen.queryByTestId('page-header-back')).not.toBeInTheDocument()
  })
})

describe('Page.Header back', () => {
  it('links to the parent above the title', () => {
    render(
      <Page.Header
        back={{ href: '/clubs', label: 'Clubs' }}
        title="Affiliates"
      />,
    )

    const back = screen.getByRole('link', { name: 'Clubs' })

    expect(back).toHaveAttribute('href', '/clubs')
    expect(back.className).toContain('text-sm')
    expect(back.className).toContain('text-muted-foreground')
    expect(screen.getByTestId('page-header').firstElementChild).toBe(back)
    // The arrow is decoration; the parent's name is the link's whole name.
    expect(back.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('renders a button when it only has a handler', async () => {
    const user = userEvent.setup()
    const handleBack = vi.fn()

    render(
      <Page.Header
        back={{ label: 'Clubs', onClick: handleBack }}
        title="Affiliates"
      />,
    )

    expect(screen.queryByRole('link')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clubs' }))

    expect(handleBack).toHaveBeenCalledTimes(1)
  })

  it('runs the handler beside the link when it has both', async () => {
    const user = userEvent.setup()
    const handleBack = vi.fn((event?: unknown) => event)

    render(
      <Page.Header
        back={{ href: '#clubs', label: 'Clubs', onClick: () => handleBack() }}
        title="Affiliates"
      />,
    )

    await user.click(screen.getByRole('link', { name: 'Clubs' }))

    expect(handleBack).toHaveBeenCalledTimes(1)
  })

  it('refuses a back link and a trail together, and a back that goes nowhere', () => {
    render(
      // @ts-expect-error — `back` and `breadcrumbs` are two ways up; pick one
      <Page.Header
        back={{ href: '/clubs', label: 'Clubs' }}
        breadcrumbs={[{ label: 'Clubs' }]}
        title="Affiliates"
      />,
    )

    // @ts-expect-error — a back with neither href nor onClick goes nowhere
    render(<Page.Header back={{ label: 'Clubs' }} title="Affiliates" />)

    expect(screen.getAllByTestId('page-header')).toHaveLength(2)
  })
})
