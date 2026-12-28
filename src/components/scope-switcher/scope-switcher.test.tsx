import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { componentMessagesPtBr } from '@turystack/react-i18n'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { SidebarIconRailContext } from '@/components/layout/sidebar/sidebar.context'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { ScopeSwitcher } from './scope-switcher'
import type { ScopeSwitcherProps } from './scope-switcher.types'

type Organization = {
  handle: string
  id: string
  name: string
  role: string
  suspended?: boolean
}

const ME: Organization = {
  handle: 'marina',
  id: 'me',
  name: 'Marina Costa',
  role: 'Owner',
}

const CLUBS: Organization[] = [
  {
    handle: 'acme',
    id: 'acme',
    name: 'Acme Logistics',
    role: 'Owner',
  },
  {
    handle: 'borealis',
    id: 'borealis',
    name: 'Borealis Freight',
    role: 'Sales manager',
  },
  {
    handle: 'frozen',
    id: 'frozen',
    name: 'Frozen Co',
    role: 'Member',
    suspended: true,
  },
]

const GROUPS = [
  {
    label: 'Your profile',
    options: [ME],
  },
  {
    label: 'Clubs',
    options: CLUBS,
  },
]

afterEach(cleanup)

function renderSwitcher(props: Partial<ScopeSwitcherProps<Organization>> = {}) {
  return render(
    <ScopeSwitcher<Organization>
      defaultValue="acme"
      groups={GROUPS}
      optionDescription={(option) => `@${option.handle} · ${option.role}`}
      optionDisabledReason={(option) =>
        option.suspended ? 'This organization is suspended' : undefined
      }
      optionLabel="name"
      optionMedia={(option) => (
        <span data-testid={`media-${option.id}`}>{option.id}</span>
      )}
      optionValue="id"
      {...props}
    />,
  )
}

function trigger() {
  return screen.getByTestId('scope-switcher-trigger')
}

describe('ScopeSwitcher', () => {
  it('shows the scope in use as a card: media, name, description', () => {
    renderSwitcher()

    const root = screen.getByTestId('scope-switcher')
    expect(root).toHaveAttribute('data-variant', 'card')
    expect(root).not.toHaveAttribute('data-collapsed')
    expect(root).toHaveClass('scope-switcher')
    expect(trigger()).toHaveClass('scope-switcher-trigger')
    expect(trigger()).toHaveAccessibleName('Acme Logistics, switch')
    expect(within(trigger()).getByTestId('media-acme')).toBeInTheDocument()
    expect(trigger()).toHaveTextContent('@acme · Owner')
    // The card's chevron is the up/down pair, never a sort or filter glyph.
    const chevron = trigger().querySelector('.scope-switcher-chevron')
    expect(
      [...(chevron?.querySelectorAll('svg') ?? [])].map((svg) =>
        svg.getAttribute('data-testid'),
      ),
    ).toEqual(['icon-chevron-up', 'icon-chevron-down'])
  })

  it('lists every scope under its group, the active one checked', async () => {
    const user = userEvent.setup()
    renderSwitcher()

    await user.click(trigger())

    const menu = await screen.findByTestId('scope-switcher-menu')
    expect(within(menu).getByText('Your profile')).toBeInTheDocument()
    expect(within(menu).getByText('Clubs')).toBeInTheDocument()
    const items = within(menu).getAllByRole('menuitemradio')
    expect(items).toHaveLength(4)
    expect(
      within(menu).getByRole('menuitemradio', { name: /Acme Logistics/ }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      within(menu).getByRole('menuitemradio', { name: /Marina Costa/ }),
    ).toHaveAttribute('aria-checked', 'false')
    expect(within(menu).getByText('@borealis · Sales manager')).toHaveClass(
      'scope-switcher-option-description',
    )
    expect(within(menu).getByTestId('media-borealis')).toBeInTheDocument()
  })

  it('switches on a pick, closes, and shows the new scope (uncontrolled)', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderSwitcher({
      onChange,
    })

    await user.click(trigger())
    await user.click(
      await screen.findByRole('menuitemradio', { name: /Borealis Freight/ }),
    )

    expect(onChange).toHaveBeenCalledWith('borealis', CLUBS[1])
    expect(screen.queryByTestId('scope-switcher-menu')).toBeNull()
    expect(trigger()).toHaveAccessibleName('Borealis Freight, switch')
  })

  it('does not call onChange when the active scope is picked again', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderSwitcher({
      onChange,
    })

    await user.click(trigger())
    await user.click(
      await screen.findByRole('menuitemradio', { name: /Acme Logistics/ }),
    )

    expect(onChange).not.toHaveBeenCalled()
  })

  it('follows a controlled value, and only it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = renderSwitcher({
      defaultValue: undefined,
      onChange,
      value: 'me',
    })

    expect(trigger()).toHaveAccessibleName('Marina Costa, switch')
    await user.click(trigger())
    await user.click(
      await screen.findByRole('menuitemradio', { name: /Acme Logistics/ }),
    )
    expect(onChange).toHaveBeenCalledWith('acme', CLUBS[0])
    expect(trigger()).toHaveAccessibleName('Marina Costa, switch')

    rerender(
      <ScopeSwitcher<Organization>
        groups={GROUPS}
        optionLabel="name"
        optionValue="id"
        value="acme"
      />,
    )
    expect(trigger()).toHaveAccessibleName('Acme Logistics, switch')
  })

  it('is driven by the keyboard: open, move, pick, and Escape', async () => {
    const user = userEvent.setup()
    function Controlled() {
      const [value, setValue] = useState<string | null>('acme')
      return (
        <ScopeSwitcher<Organization>
          groups={GROUPS}
          onChange={setValue}
          optionLabel="name"
          optionValue="id"
          value={value}
        />
      )
    }
    render(<Controlled />)

    await user.tab()
    expect(trigger()).toHaveFocus()
    await user.keyboard('{Enter}')
    await screen.findByTestId('scope-switcher-menu')
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('scope-switcher-menu')).toBeNull()
    expect(trigger()).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    await screen.findByTestId('scope-switcher-menu')
    const target = screen.getByRole('menuitemradio', {
      name: /Borealis Freight/,
    })
    for (let step = 0; step < 6 && document.activeElement !== target; step++) {
      await user.keyboard('{ArrowDown}')
    }
    expect(target).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(screen.queryByTestId('scope-switcher-menu')).toBeNull()
    expect(trigger()).toHaveAccessibleName('Borealis Freight, switch')
  })

  it('blocks a scope with a reason: never picked, still described', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderSwitcher({
      onChange,
    })

    await user.click(trigger())
    const frozen = await screen.findByRole('menuitemradio', {
      name: /Frozen Co/,
    })
    expect(frozen).toHaveAttribute('aria-disabled', 'true')
    await user.click(frozen)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('ends with a dashed create row that acts and closes', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    renderSwitcher({
      createAction: {
        label: 'Create organization',
        onSelect: onCreate,
      },
    })

    await user.click(trigger())
    const create = await screen.findByRole('menuitem', {
      name: 'Create organization',
    })
    expect(create.querySelector('.scope-switcher-create-icon')).not.toBeNull()
    await user.click(create)

    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1))
    expect(screen.queryByTestId('scope-switcher-menu')).toBeNull()
  })

  it('leaves focus where the create action put it', async () => {
    const user = userEvent.setup()

    function WithField() {
      const field = useRef<HTMLInputElement>(null)

      return (
        <>
          <input aria-label="Organization name" ref={field} />
          <ScopeSwitcher<Organization>
            createAction={{
              label: 'Create organization',
              onSelect: () => field.current?.focus(),
            }}
            defaultValue="acme"
            optionLabel="name"
            optionValue="id"
            options={CLUBS}
          />
        </>
      )
    }

    render(<WithField />)

    await user.click(trigger())
    await user.click(
      await screen.findByRole('menuitem', { name: 'Create organization' }),
    )

    const field = screen.getByRole('textbox', { name: 'Organization name' })
    await waitFor(() => expect(field).toHaveFocus())
    // Still there once every queued focus move has run.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(field).toHaveFocus()
  })

  it('refuses a blocked create row', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()
    renderSwitcher({
      createAction: {
        disabledReason: 'Your plan holds one organization',
        label: 'Create organization',
        onSelect: onCreate,
      },
    })

    await user.click(trigger())
    await user.click(
      await screen.findByRole('menuitem', { name: 'Create organization' }),
    )

    expect(onCreate).not.toHaveBeenCalled()
  })

  it('checks a row in each group that holds its own value', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderSwitcher({
      groups: [
        {
          label: 'Organizations',
          options: CLUBS.slice(0, 2),
          value: 'acme',
        },
        {
          label: 'Workspaces',
          options: [ME],
          value: 'me',
        },
      ],
      onChange,
      value: 'me',
    })

    expect(trigger()).toHaveAccessibleName('Marina Costa, switch')
    await user.click(trigger())
    expect(
      await screen.findByRole('menuitemradio', { name: /Acme/ }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: /Marina/ }),
    ).toHaveAttribute('aria-checked', 'true')
    expect(
      screen.getByRole('menuitemradio', { name: /Borealis/ }),
    ).toHaveAttribute('aria-checked', 'false')

    // A row already checked in its own group only closes.
    await user.click(screen.getByRole('menuitemradio', { name: /Acme/ }))
    expect(onChange).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(screen.queryByTestId('scope-switcher-menu')).toBeNull(),
    )

    await user.click(trigger())
    await user.click(
      await screen.findByRole('menuitemradio', { name: /Borealis/ }),
    )
    expect(onChange).toHaveBeenCalledWith('borealis', CLUBS[1])
  })

  it('ends with action rows: icon, destructive set apart, blocked with a reason', async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onDelete = vi.fn()
    const onArchive = vi.fn()
    renderSwitcher({
      actions: [
        {
          id: 'edit',
          label: 'Edit organization',
          leftSection: <svg data-testid="icon-edit" />,
          onSelect: onEdit,
        },
        {
          disabledReason: 'Only the owner archives',
          id: 'archive',
          label: 'Archive organization',
          onSelect: onArchive,
        },
        {
          divided: true,
          id: 'delete',
          label: 'Delete organization',
          onSelect: onDelete,
          variant: 'destructive',
        },
      ],
    })

    await user.click(trigger())
    const menu = await screen.findByTestId('scope-switcher-menu')
    const edit = within(menu).getByRole('menuitem', {
      name: 'Edit organization',
    })
    expect(edit.querySelector('.scope-switcher-action-icon')).not.toBeNull()
    expect(within(edit).getByTestId('icon-edit')).toBeInTheDocument()
    expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(2)
    expect(
      within(menu).getByRole('menuitem', { name: 'Delete organization' }),
    ).toHaveAttribute('data-variant', 'destructive')

    await user.click(
      within(menu).getByRole('menuitem', { name: 'Archive organization' }),
    )
    expect(onArchive).not.toHaveBeenCalled()

    await user.click(
      within(menu).getByRole('menuitem', { name: 'Edit organization' }),
    )
    await waitFor(() => expect(onEdit).toHaveBeenCalledTimes(1))
    expect(screen.queryByTestId('scope-switcher-menu')).toBeNull()
  })

  it('keeps an unlisted group out of the menu, still naming the trigger', async () => {
    const user = userEvent.setup()
    renderSwitcher({
      actions: [
        {
          id: 'edit',
          label: 'Edit organization',
          onSelect: vi.fn(),
        },
      ],
      defaultValue: 'acme',
      groups: [
        {
          label: '',
          listed: false,
          options: [CLUBS[0] as Organization],
        },
      ],
    })

    expect(trigger()).toHaveTextContent('Acme')

    await user.click(trigger())
    const menu = await screen.findByTestId('scope-switcher-menu')

    expect(within(menu).queryAllByRole('menuitemradio')).toHaveLength(0)
    expect(menu.querySelectorAll('[role="separator"]')).toHaveLength(0)
    expect(
      within(menu).getByRole('menuitem', { name: 'Edit organization' }),
    ).toBeInTheDocument()
  })

  it('takes a flat list without section titles', async () => {
    const user = userEvent.setup()
    render(
      <ScopeSwitcher<Organization>
        defaultValue="acme"
        optionLabel={(option) => option.name}
        optionValue={(option) => option.id}
        options={CLUBS}
      />,
    )

    await user.click(trigger())
    const menu = await screen.findByTestId('scope-switcher-menu')
    expect(within(menu).getAllByRole('menuitemradio')).toHaveLength(3)
    expect(menu.querySelector('.dropdown-menu-label')).toBeNull()
  })

  it('sits inline: flat, no media, no description', () => {
    renderSwitcher({
      variant: 'inline',
    })

    expect(screen.getByTestId('scope-switcher')).toHaveAttribute(
      'data-variant',
      'inline',
    )
    expect(trigger().querySelector('.scope-switcher-media')).toHaveClass(
      'hidden',
    )
    expect(trigger().querySelector('.scope-switcher-description')).toHaveClass(
      'hidden',
    )
    expect(trigger()).toHaveTextContent('Acme Logistics')
  })

  it('names the outer scope over the inner one when nested', () => {
    renderSwitcher({
      groups: [
        {
          label: 'Organization',
          options: CLUBS.slice(0, 2),
          value: 'acme',
        },
        {
          label: 'Workspaces of Acme',
          options: [ME],
          value: 'me',
        },
      ],
      nested: true,
      value: 'me',
    })

    expect(trigger()).toHaveAccessibleName('Acme Logistics, switch')
    expect(trigger().querySelector('.scope-switcher-label')).toHaveTextContent(
      'Acme Logistics',
    )
    expect(
      trigger().querySelector('.scope-switcher-description'),
    ).toHaveTextContent('Marina Costa')
    expect(within(trigger()).getByTestId('media-acme')).toBeInTheDocument()
  })

  it('folds by itself on a rail that shows only its icons', () => {
    render(
      <SidebarIconRailContext.Provider value>
        <ScopeSwitcher<Organization>
          defaultValue="acme"
          optionLabel="name"
          options={CLUBS}
          optionValue="id"
        />
      </SidebarIconRailContext.Provider>,
    )

    expect(screen.getByTestId('scope-switcher')).toHaveAttribute(
      'data-collapsed',
      'true',
    )
    expect(trigger()).toHaveClass('size-8')
    expect(trigger().querySelector('.scope-switcher-chevron')).toHaveClass(
      'hidden',
    )
    expect(trigger()).toHaveTextContent('AL')
  })

  it('collapses to the media alone and keeps its name', () => {
    renderSwitcher({
      collapsed: true,
    })

    expect(screen.getByTestId('scope-switcher')).toHaveAttribute(
      'data-collapsed',
      'true',
    )
    expect(trigger().querySelector('.scope-switcher-text')).toHaveClass(
      'hidden',
    )
    expect(trigger().querySelector('.scope-switcher-chevron')).toHaveClass(
      'hidden',
    )
    expect(within(trigger()).getByTestId('media-acme')).toBeInTheDocument()
    expect(trigger()).toHaveAccessibleName('Acme Logistics, switch')
  })

  it('stands in the initials when the scope has no media', () => {
    render(
      <ScopeSwitcher<Organization>
        collapsed
        defaultValue="acme"
        optionLabel="name"
        optionValue="id"
        options={CLUBS}
      />,
    )

    expect(trigger().querySelector('.scope-switcher-media')).toHaveTextContent(
      'AL',
    )
  })

  it('stands in a generic mark when collapsed with nothing chosen', () => {
    render(
      <ScopeSwitcher<Organization>
        collapsed
        optionLabel="name"
        optionValue="id"
        options={CLUBS}
      />,
    )

    const media = trigger().querySelector('.scope-switcher-media')
    expect(media).not.toBeNull()
    expect(media?.querySelector('[data-testid="icon-users"]')).not.toBeNull()
    expect(trigger()).toHaveAccessibleName('Choose one, switch')
  })

  it('keeps the media out of every accessible name', async () => {
    const user = userEvent.setup()
    render(
      <ScopeSwitcher<Organization>
        defaultValue="acme"
        optionLabel="name"
        optionMedia={(option) => <span>{option.id.toUpperCase()}</span>}
        optionValue="id"
        options={CLUBS}
      />,
    )

    await user.click(trigger())
    const row = await screen.findByRole('menuitemradio', {
      name: 'Borealis Freight',
    })
    expect(row).toHaveTextContent('BOREALIS')
  })

  it('reads the placeholder with nothing chosen, its own or the label', () => {
    const { rerender } = render(
      <ScopeSwitcher<Organization>
        optionLabel="name"
        optionValue="id"
        options={CLUBS}
      />,
    )
    expect(trigger()).toHaveTextContent('Choose one')
    expect(trigger().querySelector('.scope-switcher-media')).toBeNull()

    rerender(
      <ScopeSwitcher<Organization>
        optionLabel="name"
        optionValue="id"
        options={CLUBS}
        placeholder="Pick an organization"
      />,
    )
    expect(trigger()).toHaveTextContent('Pick an organization')
  })

  it('takes the name the product gives the trigger', () => {
    renderSwitcher({
      ariaLabel: 'Switch organization',
    })

    expect(trigger()).toHaveAccessibleName('Switch organization')
  })

  it('reads its words from the labels in scope', () => {
    render(
      <TuryMessagesProvider messages={componentMessagesPtBr}>
        <ScopeSwitcher<Organization>
          defaultValue="acme"
          optionLabel="name"
          optionValue="id"
          options={CLUBS}
        />
      </TuryMessagesProvider>,
    )

    expect(trigger()).toHaveAccessibleName('Acme Logistics, trocar')
  })
})

describe('ScopeSwitcher open state', () => {
  it('starts open with defaultOpen, and a pick closes it and says so', async () => {
    const onOpenChange = vi.fn()
    renderSwitcher({
      defaultOpen: true,
      onOpenChange,
    })

    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: /Borealis/ }),
    )

    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('stays shut while controlled closed, and opens when told', async () => {
    const onOpenChange = vi.fn()
    const { rerender } = renderSwitcher({
      onOpenChange,
      open: false,
    })

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()

    rerender(
      <ScopeSwitcher<Organization>
        defaultValue="acme"
        groups={GROUPS}
        onOpenChange={onOpenChange}
        open
        optionLabel="name"
        optionValue="id"
      />,
    )

    expect(await screen.findByRole('menu')).toBeInTheDocument()
  })

  describe('a group behind a row', () => {
    const BEHIND_GROUPS = [
      {
        label: 'Your profile',
        options: [ME],
      },
      {
        behind: {
          backLabel: 'Profile',
          label: '+3 clubs',
          media: <span data-testid="behind-media" />,
        },
        label: 'Clubs',
        options: CLUBS,
        value: 'acme',
      },
    ]

    it('lists only the first screen, with a row that opens the group behind it', async () => {
      const user = userEvent.setup()
      renderSwitcher({
        defaultValue: 'me',
        groups: BEHIND_GROUPS,
      })

      await user.click(trigger())
      const menu = await screen.findByRole('menu')

      expect(
        within(menu).getByRole('menuitemradio', { name: /Marina Costa/ }),
      ).toBeInTheDocument()
      expect(
        within(menu).queryByRole('menuitemradio', { name: /Acme Logistics/ }),
      ).not.toBeInTheDocument()
      expect(within(menu).getByTestId('behind-media')).toBeInTheDocument()
      expect(
        within(menu).getByRole('menuitem', { name: '+3 clubs' }),
      ).toBeInTheDocument()
    })

    it('opens the group on a second screen without closing, and goes back', async () => {
      const user = userEvent.setup()
      renderSwitcher({
        defaultValue: 'me',
        groups: BEHIND_GROUPS,
      })

      await user.click(trigger())
      await user.click(
        within(await screen.findByRole('menu')).getByRole('menuitem', {
          name: '+3 clubs',
        }),
      )

      const menu = screen.getByRole('menu')
      expect(within(menu).getByText('Clubs')).toBeInTheDocument()
      expect(
        within(menu).getByRole('menuitemradio', { name: /Acme Logistics/ }),
      ).toHaveAttribute('aria-checked', 'true')
      expect(
        within(menu).queryByRole('menuitemradio', { name: /Marina Costa/ }),
      ).not.toBeInTheDocument()

      await user.click(within(menu).getByRole('menuitem', { name: 'Profile' }))

      expect(
        within(screen.getByRole('menu')).getByRole('menuitemradio', {
          name: /Marina Costa/,
        }),
      ).toBeInTheDocument()
    })

    it('picks a scope on the second screen, and reopens on the first', async () => {
      const user = userEvent.setup()
      const onChange = vi.fn()
      renderSwitcher({
        defaultValue: 'me',
        groups: BEHIND_GROUPS,
        onChange,
      })

      await user.click(trigger())
      await user.click(
        within(await screen.findByRole('menu')).getByRole('menuitem', {
          name: '+3 clubs',
        }),
      )
      await user.click(
        within(screen.getByRole('menu')).getByRole('menuitemradio', {
          name: /Borealis Freight/,
        }),
      )

      expect(onChange).toHaveBeenCalledWith(
        'borealis',
        expect.objectContaining({
          id: 'borealis',
        }),
      )
      await waitFor(() =>
        expect(screen.queryByRole('menu')).not.toBeInTheDocument(),
      )

      await user.click(trigger())
      expect(
        within(await screen.findByRole('menu')).getByRole('menuitem', {
          name: '+3 clubs',
        }),
      ).toBeInTheDocument()
    })
  })
})
