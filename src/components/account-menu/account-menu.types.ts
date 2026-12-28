/**
 * AccountMenu
 *
 * The signed-in person's menu: who they are, the accounts they can switch
 * to, the product's own entries and sign out.
 *
 * Behavior:
 * - Opens a ~20rem menu headed by the email, a big avatar and the name — or,
 *   with `greeting`, the `accountMenu.greeting` label ("Hello, Ana!")
 * - `onEditAvatar` puts a pencil on the big avatar that changes the photo;
 *   it is a menu item, so the arrows reach it like any other row
 * - `accounts` lists the other accounts signed in on this device, Discord
 *   style, as one radio group: the current one first and checked
 *   (`aria-checked`), then each other one; picking one calls
 *   `onSwitchAccount` with its id, picking the current one only closes the
 *   menu. `onAddAccount` adds an "Add account" row under them. Either one
 *   shows the section
 * - `items` are the product's own rows (Profile, Settings…), the same
 *   `ActionMenuItem` ActionMenu takes: a label, an optional `leftSection`
 *   icon, `variant` (default or destructive), `divided` (a separator above
 *   it) and `disabledReason`, which blocks the row and says why (ARC-ERR-9)
 * - `appearance` adds the Appearance choice — System, Light, Dark, each with
 *   its icon — read from and written to the ColorSchemeProvider; it applies
 *   at once and leaves the menu open
 * - `preferences` adds more choices of the same look after it (the
 *   language…): each a small capitalised muted label over a pill of
 *   segments, one radio group of the menu (`menuitemradio`), so the menu's
 *   own arrows reach every segment. Picking one calls its `onChange` with
 *   the segment's value and leaves the menu open
 * - Sign out is always the last row and calls `onSignOut`
 * - A row's action (`items[].onSelect`, `onAddAccount`, `onEditAvatar`,
 *   `onSignOut`) runs once the menu has closed and handed focus back to the
 *   trigger, so a dialog it opens takes focus and keeps it. A switch of
 *   account is a selection and is reported on the pick
 * - Every avatar is decorative: the name beside it, or the trigger's label,
 *   is what a screen reader reads — never the initials twice
 * - `trigger`: `avatar` (default) is a round avatar button for a topbar, at
 *   the medium avatar size (2.25rem);
 *   `row` is a `Layout.Sidebar.Menu.Button` — avatar, name over email and an
 *   up-down chevron — for the sidebar footer, so it needs a
 *   `Layout.Sidebar.Provider` above it. On the icon rail the row shows the
 *   avatar alone and its tooltip is the name
 * - The avatar trigger is named by the `accountMenu.trigger` label; the row
 *   by the name, described by the email
 * - Keyboard: Enter, Space or ArrowDown open it; arrows move, Enter picks,
 *   Escape closes and gives focus back to the trigger
 * - `open`/`defaultOpen`/`onOpenChange` hold the menu from outside, as on
 *   NotificationCenter: a page can show it open straight away
 *
 * Implementation:
 * - Composes DropdownMenu (RadioGroup + RadioItem for the accounts, Item
 *   for the rest), Avatar and Layout.Sidebar.Menu.Button; its own root
 *   carries `data-trigger`
 * - Row actions are held by internal/menu-action, shared with ActionMenu
 *   and ScopeSwitcher, and run after the popup has unmounted
 * - A choice is Menu.Group + Menu.GroupLabel + Menu.RadioGroup, each segment a
 *   Menu.RadioItem painted as a pill (`account-menu-preference-*` slots)
 * - Both triggers carry the `account-menu-trigger` slot: the row receives it
 *   through ComposedSidebarMenuButton's `slotClassName` and keeps the row's
 *   look; only the avatar trigger is painted by that slot
 * - <AccountMenu user={{ name: 'Ana Souza', email: 'ana@acme.com' }}
 *     greeting onEditAvatar={openPhoto}
 *     accounts={others} onSwitchAccount={switchTo} onAddAccount={signInAnother}
 *     items={[{ id: 'profile', label: 'Profile', leftSection: <User />, onSelect: openProfile }]}
 *     appearance
 *     preferences={[{ id: 'language', label: 'Language', value: locale, onChange: setLocale,
 *       options: [{ value: 'en', label: 'English' }, { value: 'pt-br', label: 'Português' }] }]}
 *     onSignOut={signOut} />
 * - <Layout.Sidebar.Footer><AccountMenu trigger="row" user={me} onSignOut={signOut} /></Layout.Sidebar.Footer>
 *
 * Dependencies: DropdownMenu, Avatar, Layout.Sidebar, ColorSchemeProvider,
 * @base-ui/react/menu,
 * @turystack/react-hooks (useControllableState),
 * @turystack/react-icons (ChevronUp, ChevronDown, LogOut, Monitor, Moon,
 * Pencil, Sun, UserPlus)
 */

import type { ReactNode } from 'react'

import type { ActionMenuItem } from '@/components/action-menu/action-menu.types'

export type AccountMenuTrigger = 'avatar' | 'row'

/** The person signed in now. */
export type AccountMenuUser = {
  avatarSrc?: string | null // photo URL; initials stand in without one
  email: string // shown at the top and under the name
  name: string // the person's name
}

/** Another account signed in on this device. */
export type AccountMenuAccount = AccountMenuUser & {
  id: string // what onSwitchAccount receives; never empty
}

/** One row the product adds to the menu: ActionMenu's item shape. */
export type AccountMenuItem = ActionMenuItem

/** One segment of a choice. */
export type AccountMenuPreferenceOption = {
  label: string // the segment's text
  leftSection?: ReactNode // icon before the label
  value: string // what onChange receives
}

/** A choice of the menu, drawn as a pill of segments under its label. */
export type AccountMenuPreference = {
  id: string // stable key
  label: string // the label over the pill, drawn in capitals
  onChange: (value: string) => void // fires with the picked segment's value
  options: AccountMenuPreferenceOption[] // the segments, in order
  value: string // the segment checked now
}

export type AccountMenuProps = {
  accounts?: AccountMenuAccount[] // other accounts, listed after the current one
  appearance?: boolean // adds the System/Light/Dark choice; default false
  defaultOpen?: boolean // uncontrolled initial menu visibility; default false
  greeting?: boolean // "Hello, {name}!" instead of the bare name; default false
  items?: AccountMenuItem[] // the product's rows, above sign out
  onAddAccount?: () => void // adds an "Add account" row under the accounts
  onEditAvatar?: () => void // adds a pencil on the big avatar
  onOpenChange?: (open: boolean) => void // fires when the menu opens or closes
  onSignOut: () => void // the last row: ends the session
  onSwitchAccount?: (accountId: string) => void // fires with the picked account's id
  open?: boolean // controlled menu visibility
  preferences?: AccountMenuPreference[] // more choices, after the appearance
  trigger?: AccountMenuTrigger // avatar (topbar) or row (sidebar footer); default avatar
  user: AccountMenuUser // the person signed in now
}
