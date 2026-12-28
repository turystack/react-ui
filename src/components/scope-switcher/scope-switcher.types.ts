/**
 * ScopeSwitcher
 *
 * The control that says which scope — a workspace — the session acts for,
 * and switches it. The app has one organization: it is the brand, never a
 * choice here.
 *
 * Behavior:
 * - The trigger shows the scope in use; opening it lists every scope the
 *   person may switch to, the active one marked with a check. Picking one
 *   calls `onChange` with its value and closes the menu
 * - Options come in as the app's own objects with extractors (`optionValue`,
 *   `optionLabel`, `optionDescription`, `optionMedia`), like Select and
 *   SegmentedControl — nothing is pre-mapped
 * - `groups` lists them under labelled sections ("Your workspaces", "Other
 *   workspaces");
 *   given, it wins over `options`
 * - A group's own `value` checks its row apart from the switcher's: an
 *   organization and a workspace both checked. Picking a checked row closes
 * - A group with `behind` is not listed on the menu's first screen: a row at
 *   its end (`behind.label`, with `behind.media` before it and a forward
 *   chevron) opens a second screen of the same menu with that group alone,
 *   under its label, and a "‹ `behind.backLabel`" row on top that returns.
 *   Neither row closes the menu; closing it always reopens on the first
 *   screen. For the scopes a person rarely switches (their other
 *   organizations) beside the ones they switch every day (its locations)
 * - `nested` says the groups are scopes inside one another (an organization,
 *   then its workspaces): the trigger shows the first group's checked name
 *   over the last group's checked name, and the media is the outer scope's
 * - `createAction` adds a last row with a dashed "+" box that creates a new
 *   scope; it is an action, never a selection. Its `onSelect` runs once the
 *   menu has closed and handed focus back to the trigger, so a dialog it
 *   opens takes focus and keeps it
 * - `actions` are rows after the scopes, behind a separator: ActionMenu's
 *   item (icon, label, destructive, divided, disabledReason); `onSelect`
 *   runs once the menu has closed, like the create row
 * - `variant`: `card` (default) is a bordered button with the media, the name
 *   over a description line and an up-down chevron — for the top of a rail or
 *   a page; `inline` is flat and takes the type of where it sits, with a down
 *   chevron — for `Layout.Sidebar.Brand`'s title or subtitle
 * - `collapsed` shows the media alone (the icon rail); without `optionMedia`
 *   an avatar of the name's initials stands in, and with nothing chosen a
 *   generic scope mark does. The trigger keeps its name. Inside a
 *   `Layout.Sidebar` it folds by itself while the rail shows only its icons:
 *   a square button the size of the rail's icon buttons, centred, no chevron
 * - Media is decorative: the name beside it, or the trigger's label, is what
 *   a screen reader reads — never the initials before the name
 * - The trigger is named by `ariaLabel`, else the `scopeSwitcher.trigger`
 *   label with the current name; with nothing chosen it reads `placeholder`,
 *   else the `scopeSwitcher.placeholder` label
 * - `optionDisabledReason` blocks a scope and says why (ARC-ERR-9): the
 *   arrows still reach it, a tooltip shows the reason, it is never chosen
 * - Keyboard: Enter, Space or ArrowDown open it; arrows move, Enter picks,
 *   Escape closes and gives focus back to the trigger
 * - Controlled (`value` + `onChange`) or uncontrolled (`defaultValue`)
 * - The menu itself: controlled (`open` + `onOpenChange`) or uncontrolled
 *   (`defaultOpen`); picking a scope closes it and reports `false`
 *
 * Implementation:
 * - Composes DropdownMenu (RadioGroup + RadioItem for the scopes, Item for the
 *   create row) and Avatar; its own root carries `data-variant` and
 *   `data-collapsed`
 * - The create row's action is held by internal/menu-action, shared with
 *   ActionMenu and AccountMenu, and runs after the popup has unmounted
 * - <ScopeSwitcher groups={[{ label: 'Your workspaces', options: mine }, { label: 'Other workspaces', options: others }]}
 *     optionValue="id" optionLabel="name" optionDescription="role"
 *     optionMedia={(o) => <Avatar size="sm">{o.initials}</Avatar>}
 *     createAction={{ label: 'Create workspace', onSelect: create }}
 *     value={workspaceId} onChange={setWorkspaceId} />
 * - <Layout.Sidebar.Brand subtitle={<ScopeSwitcher variant="inline" options={workspaces} … />}>
 *     Acme Logistics
 *   </Layout.Sidebar.Brand>
 *   The organization is the brand's fixed title; only the workspace switches
 *
 * Dependencies: DropdownMenu, Avatar, @turystack/react-hooks
 * (useControllableState), @turystack/react-icons (ChevronUp,
 * ChevronDown, Plus, Users)
 */

import type { ReactNode } from 'react'

import type { ActionMenuItem } from '@/components/action-menu/action-menu.types'

export type ScopeSwitcherVariant = 'card' | 'inline'

/** One labelled section of scopes. */
/** The row that opens a group on a second screen of the menu. */
export type ScopeSwitcherBehind = {
  backLabel: string // the row that returns to the first screen: "Locations"
  label: string // the row that opens it: "+2 organizations"
  media?: ReactNode // before the label: stacked avatars of what is behind
}

export type ScopeSwitcherGroup<T> = {
  behind?: ScopeSwitcherBehind // lists the group on a second screen, opened by a row on the first
  label: string // the section's title, shown above its scopes
  listed?: boolean // false keeps its scopes out of the menu, still naming the trigger
  options: T[] // the app's own objects in that section
  value?: string | null // the scope checked here; default the switcher's value
}

/** A row after the scopes that acts on them: edit, delete. */
export type ScopeSwitcherAction = ActionMenuItem

/** The dashed last row that creates a new scope. */
export type ScopeSwitcherCreateAction = {
  disabledReason?: string // blocks it, arrows still reach it, tooltip says why
  label: string // what it creates: "Create workspace"
  onSelect: () => void // runs once the menu has closed
}

export type ScopeSwitcherProps<T> = {
  actions?: ScopeSwitcherAction[] // rows after the scopes: edit, delete
  ariaLabel?: string // names the trigger; default the scopeSwitcher.trigger label
  collapsed?: boolean // media alone, for the icon rail; default false
  createAction?: ScopeSwitcherCreateAction // dashed "+" row at the bottom
  defaultOpen?: boolean // uncontrolled initial menu visibility; default false
  defaultValue?: string | null // uncontrolled initial scope
  groups?: ScopeSwitcherGroup<T>[] // labelled sections; wins over options
  nested?: boolean // groups are scopes inside one another: trigger shows the first's name over the last's; default false
  onChange?: (value: string, option: T) => void // fires with the picked scope's value
  onOpenChange?: (open: boolean) => void // fires when the menu opens or closes
  open?: boolean // controlled menu visibility
  optionDescription?: keyof T | ((option: T) => ReactNode) // second line: "@handle · Role"
  optionDisabledReason?: keyof T | ((option: T) => string | undefined) // blocks; says why
  optionLabel: keyof T | ((option: T) => string) // the scope's name
  optionMedia?: keyof T | ((option: T) => ReactNode) // avatar or logo before the name
  optionValue: keyof T | ((option: T) => string) // the scope's id
  options?: T[] // the app's own scopes, ungrouped
  placeholder?: string // trigger text with nothing chosen; default a label
  value?: string | null // controlled scope
  variant?: ScopeSwitcherVariant // card (bordered) or inline (flat); default card
}
