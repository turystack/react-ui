import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/**
 * Whether the browser has taken over: false on a server and in the first
 * drawing over its HTML, true at once in an app that only runs in a browser.
 * For a part that cannot be drawn without a page.
 */
export function useIsHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}
