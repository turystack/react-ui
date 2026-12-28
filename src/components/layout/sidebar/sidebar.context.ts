import { createContext, useContext } from 'react'

import type { SidebarContextValue } from './sidebar.types'

export const SidebarContext = createContext<SidebarContextValue | null>(null)

/**
 * The state of the nearest sidebar. Throws outside one, because every caller
 * of this hook is asking a question — "am I collapsed?" — that has no honest
 * answer where there is no sidebar.
 */
export function useSidebar(): SidebarContextValue {
  const value = useContext(SidebarContext)

  if (!value) {
    throw new Error('useSidebar must be used within a Layout.Sidebar.Provider')
  }

  return value
}

/**
 * The same state, or `null` where there is no sidebar.
 *
 * `Layout` asks this rather than `useSidebar()` because the answer decides
 * what the shell *is*: inside a provider the layout root is the content pane
 * beside the rail, and outside one it is the whole viewport. Both are ordinary,
 * so the absence is a value here rather than an error.
 */
export function useOptionalSidebar(): SidebarContextValue | null {
  return useContext(SidebarContext)
}

/**
 * Whether the rail is showing only its icons right now, set by <Sidebar>.
 *
 * `state` alone cannot say it once `collapsible="hover"` exists: an unpinned
 * hover rail is `collapsed` while it lies over the content at full width, and
 * a part that hid its words (a Group.Label) or named itself from its tooltip
 * (a Menu.Button) on `state` would do so over a rail that shows the words.
 * Internal: it is how the rail tells its parts what it looks like.
 */
export const SidebarIconRailContext = createContext(false)

/**
 * Whether the nearest rail shows only its icons right now — false outside a
 * rail. Internal: a part drawn inside the rail (ScopeSwitcher) folds to the
 * strip's width by it, without the app passing the rail's state down.
 */
export function useSidebarIconRail(): boolean {
  return useContext(SidebarIconRailContext)
}
