import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { Breadcrumb } from '@/components/breadcrumb'
import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { Sidebar } from '@/components/layout/sidebar/sidebar'
import { NotificationCard } from '@/components/notification-card'
import { Page } from '@/components/page'
import { TuryProvider } from '@/components/tury-provider'

import { NavigationProvider } from './navigation-provider'
import { isInternalHref } from './use-link-click'

function renderWithRouter(ui: ReactNode) {
  const navigate = vi.fn()

  render(<NavigationProvider navigate={navigate}>{ui}</NavigationProvider>)

  return navigate
}

/** Every part of the library that renders an internal href, by its link. */
const LINKS: [string, ReactNode, () => HTMLElement][] = [
  [
    'Page.Header back',
    <Page.Header
      back={{
        href: '/people',
        label: 'People',
      }}
      key="back"
      title="Ana"
    />,
    () => screen.getByTestId('page-header-back'),
  ],
  [
    'Page.Header breadcrumbs',
    <Page.Header
      breadcrumbs={[
        {
          href: '/people',
          label: 'People',
        },
        {
          label: 'Ana',
        },
      ]}
      key="breadcrumbs"
      title="Ana"
    />,
    () =>
      screen.getByRole('link', {
        name: 'People',
      }),
  ],
  [
    'Breadcrumb.Link',
    <Breadcrumb.Link href="/people" key="crumb">
      People
    </Breadcrumb.Link>,
    () =>
      screen.getByRole('link', {
        name: 'People',
      }),
  ],
  [
    'Button href',
    <Button href="/people" key="button">
      People
    </Button>,
    () =>
      screen.getByRole('link', {
        name: 'People',
      }),
  ],
  [
    'Card href named by its title',
    <Card href="/people" key="card-title">
      <Card.Header>
        <Card.Title>People</Card.Title>
      </Card.Header>
    </Card>,
    () =>
      screen.getByRole('link', {
        name: 'People',
      }),
  ],
  [
    'Card href named by ariaLabel',
    <Card ariaLabel="People" href="/people" key="card-label">
      <Card.Content>All the people</Card.Content>
    </Card>,
    () =>
      screen.getByRole('link', {
        name: 'People',
      }),
  ],
  [
    'Sidebar.Menu.Sub.Button',
    <Sidebar.Provider key="sidebar">
      <Sidebar>
        <Sidebar.Menu>
          <Sidebar.Menu.Item>
            <Sidebar.Menu.Sub>
              <Sidebar.Menu.Sub.Item>
                <Sidebar.Menu.Sub.Button href="/people">
                  People
                </Sidebar.Menu.Sub.Button>
              </Sidebar.Menu.Sub.Item>
            </Sidebar.Menu.Sub>
          </Sidebar.Menu.Item>
        </Sidebar.Menu>
      </Sidebar>
    </Sidebar.Provider>,
    () =>
      screen.getByRole('link', {
        name: 'People',
      }),
  ],
  [
    'NotificationCard href',
    <NotificationCard
      key="notification"
      notification={{
        at: new Date(),
        href: '/people',
        id: 'n1',
        title: 'People',
      }}
    />,
    () => screen.getByRole('link'),
  ],
]

describe('NavigationProvider', () => {
  it.each(LINKS)(
    '%s follows the router on a plain click and stays a real link',
    async (_name, ui, link) => {
      const navigate = renderWithRouter(ui)

      expect(link()).toHaveAttribute('href', '/people')

      await userEvent.click(link())

      expect(navigate).toHaveBeenCalledWith('/people')
    },
  )

  it.each(LINKS)(
    '%s leaves a modified click to the browser',
    (_name, ui, link) => {
      const navigate = renderWithRouter(ui)

      for (const modifier of [
        {
          metaKey: true,
        },
        {
          ctrlKey: true,
        },
        {
          shiftKey: true,
        },
        {
          altKey: true,
        },
        {
          button: 1,
        },
      ]) {
        const followed = fireEvent.click(link(), modifier)

        // fireEvent returns false when a handler cancelled the default.
        expect(followed).toBe(true)
      }

      expect(navigate).not.toHaveBeenCalled()
    },
  )

  it('cancels the document load it replaces', () => {
    renderWithRouter(<Button href="/people">People</Button>)

    const followed = fireEvent.click(
      screen.getByRole('link', {
        name: 'People',
      }),
    )

    expect(followed).toBe(false)
  })

  it('runs the caller onClick first and steps aside when it cancelled', async () => {
    const onClick = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault(),
    )
    const navigate = renderWithRouter(
      <Button href="/people" onClick={onClick}>
        People
      </Button>,
    )

    await userEvent.click(
      screen.getByRole('link', {
        name: 'People',
      }),
    )

    expect(onClick).toHaveBeenCalledTimes(1)
    expect(navigate).not.toHaveBeenCalled()
  })

  it('leaves an external link and a new-tab link to the browser', async () => {
    const navigate = renderWithRouter(
      <>
        <Button href="https://example.com">Docs</Button>
        <Button external href="/people">
          People
        </Button>
      </>,
    )

    await userEvent.click(
      screen.getByRole('link', {
        name: 'Docs',
      }),
    )
    fireEvent.click(
      screen.getByRole('link', {
        name: 'People',
      }),
    )

    expect(navigate).not.toHaveBeenCalled()
  })

  it('lets the app decide which hrefs are its own', async () => {
    const navigate = vi.fn()

    render(
      <NavigationProvider
        isInternal={(href) => href.startsWith('https://app.example.com/')}
        navigate={navigate}
      >
        <Button href="https://app.example.com/people">People</Button>
      </NavigationProvider>,
    )

    await userEvent.click(
      screen.getByRole('link', {
        name: 'People',
      }),
    )

    expect(navigate).toHaveBeenCalledWith('https://app.example.com/people')
  })

  it('is a plain anchor with no router', () => {
    render(<Button href="/people">People</Button>)

    const followed = fireEvent.click(
      screen.getByRole('link', {
        name: 'People',
      }),
    )

    expect(followed).toBe(true)
  })

  it('reaches the links through TuryProvider', async () => {
    const navigate = vi.fn()

    render(
      <TuryProvider
        navigation={{
          navigate,
        }}
      >
        <Page.Header
          back={{
            href: '/people',
            label: 'People',
          }}
          title="Ana"
        />
      </TuryProvider>,
    )

    await userEvent.click(screen.getByTestId('page-header-back'))

    expect(navigate).toHaveBeenCalledWith('/people')
  })

  it.each([
    ['/people/42', true],
    ['/?tab=a', true],
    ['//cdn.example.com/a', false],
    ['https://example.com', false],
    ['mailto:ana@example.com', false],
    ['#section', false],
  ])('reads %s as internal: %s', (href, internal) => {
    expect(isInternalHref(href)).toBe(internal)
  })
})
