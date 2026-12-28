import { type ReactNode, useEffect, useRef } from 'react'

/**
 * Mounted inside the open popup; its cleanup is the moment the popup has
 * left. The popup's focus manager queues the return of focus to the trigger
 * in a layout-effect cleanup, which runs before this passive one — so a
 * microtask queued here runs after focus is back, and a dialog the action
 * opens takes focus from there and keeps it.
 */
function ClosedSentinel({ onClosed }: { onClosed: () => void }) {
  const onClosedRef = useRef(onClosed)
  onClosedRef.current = onClosed

  useEffect(
    () => () => {
      onClosedRef.current()
    },
    [],
  )

  return null
}

/**
 * Holds a menu row's action until the menu has closed and handed focus back
 * to its trigger, then runs it — so a dialog the action opens is not robbed
 * of focus by the menu's own focus return. ActionMenu, AccountMenu and
 * ScopeSwitcher share it.
 *
 * `defer(action)` goes in the row's click handler; `sentinel` goes inside
 * the menu's popup (DropdownMenu.Content). Only the last deferred action
 * runs, once, on the microtask after the popup unmounts.
 */
export function useDeferredMenuAction(): {
  defer: (action: () => void) => void
  sentinel: ReactNode
} {
  const pending = useRef<(() => void) | null>(null)

  function runPending() {
    const action = pending.current
    pending.current = null

    if (action) {
      queueMicrotask(action)
    }
  }

  return {
    defer: (action) => {
      pending.current = action
    },
    sentinel: <ClosedSentinel onClosed={runPending} />,
  }
}
