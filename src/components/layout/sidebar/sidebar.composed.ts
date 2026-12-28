import type { ComponentType, PropsWithChildren } from 'react'

import { Sidebar } from './sidebar'
import type { SidebarMenuButtonProps } from './sidebar.types'

/** The slot class a composer adds to the Sidebar part it paints. */
export type SidebarComposedProps = {
  slotClassName?: string
}

/**
 * `Sidebar.Menu.Button` as the components of this package see it: the public
 * contract plus the slot class a composer adds to the row it paints
 * (AccountMenu's `account-menu-trigger`), and whatever a composing parent
 * injects at runtime (`DropdownMenu.Trigger asChild`). Same component, wider
 * type; outside the barrel on purpose, so a consumer of the package can never
 * reach it. The slot class has its own name: a `className` or `style` a
 * parent injects at runtime is still dropped.
 */
export const ComposedSidebarMenuButton = Sidebar.Menu.Button as ComponentType<
  PropsWithChildren<SidebarMenuButtonProps> &
    SidebarComposedProps & {
      [attribute: string]: unknown
    }
>
