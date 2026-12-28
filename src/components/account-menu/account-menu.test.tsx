import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { componentMessagesPtBr } from '@turystack/react-i18n'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ColorSchemeProvider } from '@/components/color-scheme-provider'
import { Sidebar } from '@/components/layout/sidebar'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { AccountMenu } from './account-menu'
import type { AccountMenuProps } from './account-menu.types'

const USER = {
  email: 'ana@acme.com',
  name: 'Ana Souza',
}

const OTHERS = [
  {
    email: 'ana@borealis.com',
    id: 'account-borealis',
    name: 'Ana at Borealis',
  },
]

afterEach(cleanup)

function renderMenu(props: Partial<AccountMenuProps> = {}) {
  return render(
    <AccountMenu onSignOut={() => undefined} user={USER} {...props} />,
  )
}

async function openMenu() {
  const user = userEvent.setup()
  await user.click(screen.getByTestId('account-menu-trigger'))
  return {
    menu: await screen.findByTestId('account-menu-menu'),
    user,
  }
}

describe('AccountMenu', () => {
  it('is a round avatar button by default, named by the label', () => {
    renderMenu()

    const root = screen.getByTestId('account-menu')
    expect(root).toHaveClass('account-menu')
    expect(root).toHaveAttribute('data-trigger', 'avatar')
    const trigger = screen.getByTestId('account-menu-trigger')
    expect(trigger).toHaveClass('account-menu-trigger')
    expect(trigger).toHaveAccessibleName('Account of Ana Souza')
    expect(trigger).toHaveTextContent('AS')
  })

  it('heads the menu with the email, a big avatar and the name', async () => {
    renderMenu()
    const { menu } = await openMenu()

    const header = within(menu).getByTestId('account-menu-header')
    expect(within(header).getByText('ana@acme.com')).toHaveClass(
      'account-menu-email',
    )
    expect(within(header).getByText('Ana Souza')).toHaveClass(
      'account-menu-greeting',
    )
    expect(header.querySelector('.account-menu-avatar')).not.toBeNull()
    expect(within(menu).queryByTestId('account-menu-edit-avatar')).toBeNull()
  })

  it('greets by name when asked to', async () => {
    renderMenu({
      greeting: true,
    })
    const { menu } = await openMenu()

    expect(within(menu).getByText('Hello, Ana Souza!')).toBeInTheDocument()
  })

  it('offers to change the photo from the big avatar', async () => {
    const onEditAvatar = vi.fn()
    renderMenu({
      onEditAvatar,
    })
    const { menu, user } = await openMenu()

    const edit = within(menu).getByRole('menuitem', { name: 'Change photo' })
    expect(edit).toHaveClass('account-menu-edit-avatar')
    await user.click(edit)

    await waitFor(() => expect(onEditAvatar).toHaveBeenCalledTimes(1))
  })

  it('lists the accounts as a radio group, the current one checked', async () => {
    const onSwitchAccount = vi.fn()
    renderMenu({
      accounts: OTHERS,
      onSwitchAccount,
    })
    const { menu, user } = await openMenu()

    expect(within(menu).getByText('Switch account')).toBeInTheDocument()
    const rows = within(menu).getAllByRole('menuitemradio')
    expect(rows).toHaveLength(2)
    // The avatar's initials stay out of the name: "Ana Souza…", not "ASAna…".
    const [current, other] = rows
    expect(current).toHaveAccessibleName(/^Ana Souza\s*ana@acme\.com$/)
    expect(current).toHaveAttribute('aria-checked', 'true')
    expect(other).toHaveAccessibleName(/^Ana at Borealis\s*ana@borealis\.com$/)
    expect(other).toHaveAttribute('aria-checked', 'false')

    await user.click(other)
    expect(onSwitchAccount).toHaveBeenCalledWith('account-borealis')
    expect(screen.queryByTestId('account-menu-menu')).toBeNull()
  })

  it('only closes when the current account is picked again', async () => {
    const onSwitchAccount = vi.fn()
    renderMenu({
      accounts: OTHERS,
      onSwitchAccount,
    })
    const { menu, user } = await openMenu()

    const [current] = within(menu).getAllByRole('menuitemradio')
    await user.click(current)

    expect(onSwitchAccount).not.toHaveBeenCalled()
  })

  it('adds an account from its own row', async () => {
    const onAddAccount = vi.fn()
    renderMenu({
      onAddAccount,
    })
    const { menu, user } = await openMenu()

    await user.click(
      within(menu).getByRole('menuitem', { name: 'Add account' }),
    )

    await waitFor(() => expect(onAddAccount).toHaveBeenCalledTimes(1))
  })

  it('leaves the accounts section out when there is nothing to switch to', async () => {
    renderMenu()
    const { menu } = await openMenu()

    expect(within(menu).queryByText('Switch account')).toBeNull()
    expect(within(menu).getAllByRole('menuitem')).toHaveLength(1)
  })

  it('renders the product rows: icon, destructive, blocked with a reason', async () => {
    const onProfile = vi.fn()
    const onDelete = vi.fn()
    const onBilling = vi.fn()
    renderMenu({
      items: [
        {
          id: 'profile',
          label: 'Profile',
          leftSection: <svg data-testid="profile-icon" />,
          onSelect: onProfile,
        },
        {
          disabledReason: 'Only owners see billing',
          id: 'billing',
          label: 'Billing',
          onSelect: onBilling,
        },
        {
          id: 'delete',
          label: 'Delete account',
          onSelect: onDelete,
          variant: 'destructive',
        },
      ],
    })
    const { menu, user } = await openMenu()

    const profile = within(menu).getByRole('menuitem', { name: 'Profile' })
    expect(within(profile).getByTestId('profile-icon')).toBeInTheDocument()
    const billing = within(menu).getByRole('menuitem', { name: 'Billing' })
    expect(billing).toHaveAttribute('aria-disabled', 'true')
    await user.click(billing)
    expect(onBilling).not.toHaveBeenCalled()

    expect(
      within(menu).getByRole('menuitem', { name: 'Delete account' }),
    ).toHaveAttribute('data-variant', 'destructive')

    await user.click(profile)
    await waitFor(() => expect(onProfile).toHaveBeenCalledTimes(1))
  })

  it('draws a separator above a divided row', async () => {
    renderMenu({
      items: [
        {
          id: 'profile',
          label: 'Profile',
          onSelect: () => undefined,
        },
        {
          divided: true,
          id: 'delete',
          label: 'Delete account',
          onSelect: () => undefined,
          variant: 'destructive',
        },
      ],
    })
    const { menu } = await openMenu()

    const separators = within(menu).getAllByRole('separator')
    const remove = within(menu).getByRole('menuitem', {
      name: 'Delete account',
    })
    // Before items, between the two rows, and before sign out.
    expect(separators).toHaveLength(3)
    expect(remove.previousElementSibling).toBe(separators[1])
  })

  it('leaves focus where the action of a row put it', async () => {
    function WithField() {
      const field = useRef<HTMLInputElement>(null)

      return (
        <>
          <input aria-label="Display name" ref={field} />
          <AccountMenu
            items={[
              {
                id: 'profile',
                label: 'Profile',
                onSelect: () => field.current?.focus(),
              },
            ]}
            onSignOut={() => undefined}
            user={USER}
          />
        </>
      )
    }

    render(<WithField />)
    const { menu, user } = await openMenu()
    await user.click(within(menu).getByRole('menuitem', { name: 'Profile' }))

    const field = screen.getByRole('textbox', { name: 'Display name' })
    await waitFor(() => expect(field).toHaveFocus())
    // Still there once every queued focus move has run.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(field).toHaveFocus()
  })

  it('signs out from the last row', async () => {
    const onSignOut = vi.fn()
    renderMenu({
      items: [
        {
          id: 'profile',
          label: 'Profile',
          onSelect: () => undefined,
        },
      ],
      onSignOut,
    })
    const { menu, user } = await openMenu()

    const rows = within(menu).getAllByRole('menuitem')
    expect(rows[rows.length - 1]).toHaveAccessibleName('Sign out')
    await user.click(rows[rows.length - 1])

    await waitFor(() => expect(onSignOut).toHaveBeenCalledTimes(1))
  })

  it('is driven by the keyboard: open, move, pick, and Escape', async () => {
    const user = userEvent.setup()
    const onSignOut = vi.fn()
    renderMenu({
      onSignOut,
    })

    await user.tab()
    const trigger = screen.getByTestId('account-menu-trigger')
    expect(trigger).toHaveFocus()
    await user.keyboard('{Enter}')
    await screen.findByTestId('account-menu-menu')
    await user.keyboard('{Escape}')
    expect(screen.queryByTestId('account-menu-menu')).toBeNull()
    expect(trigger).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    await screen.findByTestId('account-menu-menu')
    const signOut = screen.getByRole('menuitem', { name: 'Sign out' })
    for (let step = 0; step < 4 && document.activeElement !== signOut; step++) {
      await user.keyboard('{ArrowDown}')
    }
    expect(signOut).toHaveFocus()
    await user.keyboard('{Enter}')

    await waitFor(() => expect(onSignOut).toHaveBeenCalledTimes(1))
  })

  it('is the sidebar footer row with trigger="row"', async () => {
    const user = userEvent.setup()
    render(
      <Sidebar.Provider>
        <Sidebar>
          <Sidebar.Footer>
            <AccountMenu
              onSignOut={() => undefined}
              trigger="row"
              user={USER}
            />
          </Sidebar.Footer>
        </Sidebar>
      </Sidebar.Provider>,
    )

    expect(screen.getByTestId('account-menu')).toHaveAttribute(
      'data-trigger',
      'row',
    )
    const row = screen.getByRole('button', { name: 'Ana Souza' })
    expect(row).toHaveAccessibleDescription(/ana@acme\.com/)
    // The row carries the trigger slot beside its own, and keeps the row look.
    expect(row).toHaveClass(
      'account-menu-trigger',
      'layout-sidebar-menu-button',
    )
    expect(row).not.toHaveClass('rounded-full')
    expect(row).toHaveAttribute('data-testid', 'account-menu-trigger')

    await user.click(row)
    expect(await screen.findByTestId('account-menu-menu')).toBeInTheDocument()
  })

  it('reads its words from the labels in scope', async () => {
    render(
      <TuryMessagesProvider messages={componentMessagesPtBr}>
        <AccountMenu
          greeting
          onAddAccount={() => undefined}
          onSignOut={() => undefined}
          user={USER}
        />
      </TuryMessagesProvider>,
    )

    expect(screen.getByTestId('account-menu-trigger')).toHaveAccessibleName(
      'Conta de Ana Souza',
    )
    const { menu } = await openMenu()
    expect(within(menu).getByText('Olá, Ana Souza!')).toBeInTheDocument()
    expect(within(menu).getByText('Trocar de conta')).toBeInTheDocument()
    expect(
      within(menu).getByRole('menuitem', { name: 'Adicionar conta' }),
    ).toBeInTheDocument()
    expect(
      within(menu).getByRole('menuitem', { name: 'Sair' }),
    ).toBeInTheDocument()
  })
})

describe('AccountMenu choices', () => {
  const LANGUAGE = {
    id: 'language',
    label: 'Language',
    options: [
      {
        label: 'English',
        value: 'en',
      },
      {
        label: 'Português',
        value: 'pt-br',
      },
    ],
    value: 'en',
  }

  function renderWithScheme(props: Partial<AccountMenuProps> = {}) {
    localStorage.clear()

    return render(
      <ColorSchemeProvider defaultColorScheme="system">
        <AccountMenu onSignOut={() => undefined} user={USER} {...props} />
      </ColorSchemeProvider>,
    )
  }

  it('draws the appearance as a labelled pill of three segments, each with its icon', async () => {
    renderWithScheme({
      appearance: true,
    })
    const { menu } = await openMenu()

    const group = within(menu).getByRole('group', { name: 'Appearance' })
    expect(group).toHaveClass('account-menu-preference')
    expect(within(group).getByText('Appearance')).toHaveClass(
      'account-menu-preference-label',
    )
    const segments = within(group).getAllByRole('menuitemradio')
    expect(segments.map((segment) => segment.textContent)).toEqual([
      'System',
      'Light',
      'Dark',
    ])
    for (const segment of segments) {
      expect(segment).toHaveClass('account-menu-preference-option')
      expect(segment.querySelector('svg')).not.toBeNull()
    }
    expect(segments[0]).toHaveAttribute('aria-checked', 'true')
  })

  it('applies an appearance at once and leaves the menu open', async () => {
    renderWithScheme({
      appearance: true,
    })
    const { menu, user } = await openMenu()

    await user.click(within(menu).getByRole('menuitemradio', { name: 'Dark' }))

    expect(screen.getByTestId('account-menu-menu')).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('menuitemradio', { name: 'Dark' }),
      ).toHaveAttribute('aria-checked', 'true'),
    )
    expect(localStorage.getItem('turystack-color-scheme')).toBe('dark')
  })

  it('hands a pick of a preference to the product, after the rows and before sign out', async () => {
    const onChange = vi.fn()
    renderMenu({
      items: [
        {
          id: 'profile',
          label: 'Profile',
          onSelect: () => undefined,
        },
      ],
      preferences: [
        {
          ...LANGUAGE,
          onChange,
        },
      ],
    })
    const { menu, user } = await openMenu()

    const group = within(menu).getByRole('group', { name: 'Language' })
    expect(
      within(group).getByRole('menuitemradio', { name: 'English' }),
    ).toHaveAttribute('aria-checked', 'true')
    await user.click(
      within(group).getByRole('menuitemradio', { name: 'Português' }),
    )
    expect(onChange).toHaveBeenCalledWith('pt-br')
    expect(screen.getByTestId('account-menu-menu')).toBeInTheDocument()

    const order = [
      ...menu.querySelectorAll('[role="menuitem"], [role="menuitemradio"]'),
    ].map((row) => row.textContent)
    expect(order).toEqual(['Profile', 'English', 'Português', 'Sign out'])
  })

  it('reaches every segment with the menu’s own arrows', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    renderMenu({
      preferences: [
        {
          ...LANGUAGE,
          onChange,
        },
      ],
    })

    await user.tab()
    await user.keyboard('{ArrowDown}')
    await screen.findByTestId('account-menu-menu')
    const portuguese = screen.getByRole('menuitemradio', { name: 'Português' })
    for (
      let step = 0;
      step < 4 && document.activeElement !== portuguese;
      step++
    ) {
      await user.keyboard('{ArrowDown}')
    }
    expect(portuguese).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(onChange).toHaveBeenCalledWith('pt-br')
  })

  it('reads the appearance words from the labels in scope', async () => {
    localStorage.clear()
    render(
      <TuryMessagesProvider messages={componentMessagesPtBr}>
        <ColorSchemeProvider defaultColorScheme="light">
          <AccountMenu appearance onSignOut={() => undefined} user={USER} />
        </ColorSchemeProvider>
      </TuryMessagesProvider>,
    )
    const { menu } = await openMenu()

    const group = within(menu).getByRole('group', { name: 'Aparência' })
    expect(
      within(group)
        .getAllByRole('menuitemradio')
        .map((segment) => segment.textContent),
    ).toEqual(['Sistema', 'Claro', 'Escuro'])
  })

  it('has no choices unless asked', async () => {
    renderMenu()
    const { menu } = await openMenu()

    expect(within(menu).queryByRole('menuitemradio')).toBeNull()
    expect(within(menu).queryByTestId('account-menu-preference')).toBeNull()
  })
})

describe('AccountMenu open state', () => {
  it('starts open with defaultOpen and reports closing', async () => {
    const onOpenChange = vi.fn()
    renderMenu({
      defaultOpen: true,
      onOpenChange,
    })

    expect(await screen.findByTestId('account-menu-menu')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')

    expect(onOpenChange).toHaveBeenLastCalledWith(false)
  })

  it('follows a controlled open and asks before opening', async () => {
    const onOpenChange = vi.fn()
    const { rerender } = renderMenu({
      onOpenChange,
      open: false,
    })

    await userEvent.click(screen.getByTestId('account-menu-trigger'))

    await waitFor(() => expect(onOpenChange).toHaveBeenLastCalledWith(true))
    expect(screen.queryByTestId('account-menu-menu')).not.toBeInTheDocument()

    rerender(
      <AccountMenu
        onOpenChange={onOpenChange}
        onSignOut={() => undefined}
        open
        user={USER}
      />,
    )

    expect(await screen.findByTestId('account-menu-menu')).toBeInTheDocument()
  })
})
