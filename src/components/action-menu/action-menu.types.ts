/**
 * ActionMenu
 *
 * One list of actions on an entity, drawn on whichever surface needs it — the
 * row of a table, the header of a side panel, the detail page — so the three
 * never drift apart.
 *
 * Behavior:
 * - `as="dropdown"` (default) is a ghost kebab that opens every action in a
 *   menu; `as="buttons"` shows the first `max` actions as small outline
 *   buttons (a destructive one as a destructive button) and folds the rest
 *   into the same kebab, which only appears when something is left over
 * - An empty `actions` renders nothing: no kebab that opens an empty menu
 * - `variant: 'destructive'` paints the item as a destructive one; `divided`
 *   draws a separator above it in the menu, to set a dangerous action apart.
 *   A divider above the first item of a menu is dropped
 * - `disabledReason` blocks an action and says why: the button or the menu
 *   item stays reachable, a tooltip shows the reason on hover and keyboard
 *   focus, and the control is described by it (ARC-ERR-9). The reason comes
 *   from `reasonOf(entity.can.verb)` or a Protected renderer's `reason`
 * - A menu action's `onSelect` runs after the menu has closed and handed
 *   focus back to the kebab, so a dialog it opens takes focus and keeps it.
 *   A button action's `onSelect` runs on click
 * - The menu confirms nothing on its own: an action that needs a
 *   confirmation, or reaches more than its name says, opens a Confirm or an
 *   ActionImpact from its `onSelect`
 * - The kebab is named by `ariaLabel`, or the `actionMenu.more` label
 * - The open menu always heads its items with the `actionMenu.label` label
 *   ("Options"), which names the group of items for a screen reader too —
 *   every menu of actions reads the same, on whichever surface it opens
 * - The menu is as wide as its longest label — at least 12rem, never more
 *   than 20rem — so "Store information" reads on one line, not two
 *
 * Implementation:
 * - Composes DropdownMenu (items, destructive variant, disabledReason) and
 *   Button; its own root carries the `as` axis, because the kebab is a Button
 *   that publishes its own data-variant and data-size
 * - `onSelect` is held while the menu closes and run from the cleanup of a
 *   sentinel inside the popup — after the popup's focus manager has queued
 *   the return of focus to the kebab — on the next microtask
 * - The menu's popup takes `width="max-content"`; its items sit in an
 *   `action-menu-menu` slot whose min/max width bounds that content width
 * - The heading is a DropdownMenu.Label inside one DropdownMenu.Group around
 *   the items, so it is the group's accessible name, not a loose line
 * - In a Table, the column that holds it takes `align: 'center'`: the lone
 *   kebab sits in the middle of its cell
 * - No context-menu surface: react-ui has no ContextMenu yet
 * - const actions: ActionMenuItem[] = [
 *     { id: 'edit', label: 'Edit', leftSection: <EditIcon />, onSelect: edit },
 *     { id: 'delete', label: 'Delete', variant: 'destructive', divided: true,
 *       disabledReason: reasonOf(order.can.delete), onSelect: askDelete },
 *   ]
 * - <ActionMenu actions={actions} />
 * - <ActionMenu actions={actions} as="buttons" max={2} />
 *
 * Dependencies: DropdownMenu, Button; labels provider; @turystack/react-icons
 */

import type { ReactNode } from 'react'

export type ActionMenuAs = 'dropdown' | 'buttons'

export type ActionMenuItemVariant = 'default' | 'destructive'

export type ActionMenuItem = {
  id: string // stable key of the action
  label: string // what the action does, as the reader reads it
  leftSection?: ReactNode // icon before the label
  variant?: ActionMenuItemVariant // destructive paints it as dangerous; default default
  divided?: boolean // separator above it in the menu
  disabledReason?: string // blocks it, stays reachable, tooltip says why
  onSelect: () => void // runs the action; in a menu, after it closes
}

export type ActionMenuModeProps =
  | {
      as?: 'dropdown' // every action in the kebab's menu
      max?: never // only the buttons surface shows actions outside the menu
    }
  | {
      as: 'buttons' // the first `max` actions as buttons, the rest in the kebab
      max?: number // how many actions become buttons; default 2
    }

export type ActionMenuProps = ActionMenuModeProps & {
  actions: ActionMenuItem[] // the entity's actions, in the order they read
  ariaLabel?: string // names the kebab; default the actionMenu.more label
}
