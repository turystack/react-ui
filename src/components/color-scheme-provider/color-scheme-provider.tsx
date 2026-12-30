import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react'

import { COLOR_SCHEME_STORAGE_KEY } from './color-scheme-provider.constants'
import { ColorSchemeContext } from './color-scheme-provider.context'
import type {
  ColorScheme,
  ColorSchemeProviderProps,
  ResolvedColorScheme,
} from './color-scheme-provider.types'

const MEDIA_QUERY = '(prefers-color-scheme: dark)'

function getSystemScheme(): ResolvedColorScheme {
  const prefersDark = window.matchMedia(MEDIA_QUERY).matches

  return prefersDark ? 'dark' : 'light'
}

function isColorScheme(value: string | null): value is ColorScheme {
  return value === 'system' || value === 'dark' || value === 'light'
}

/** The browser tells the other tabs of a change, never the one that made it. */
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  const handleStorage = (event: StorageEvent) => {
    // A null key is another tab clearing everything.
    if (
      event.storageArea === localStorage &&
      (event.key === COLOR_SCHEME_STORAGE_KEY || event.key === null)
    ) {
      listener()
    }
  }

  listeners.add(listener)
  window.addEventListener('storage', handleStorage)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', handleStorage)
  }
}

function disableTransitionsTemporarily() {
  const style = document.createElement('style')
  style.appendChild(
    document.createTextNode(
      '*,*::before,*::after{-webkit-transition:none!important;transition:none!important}',
    ),
  )
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

function applyColorScheme(scheme: ColorScheme) {
  const root = document.documentElement
  const resolved = scheme === 'system' ? getSystemScheme() : scheme
  const restoreTransitions = disableTransitionsTemporarily()

  root.classList.remove('light', 'dark')
  root.classList.add(resolved)
  root.dataset.colorScheme = resolved

  restoreTransitions()
}

export function ColorSchemeProvider({
  children,
  defaultColorScheme = 'system',
}: ColorSchemeProviderProps) {
  const colorScheme = useSyncExternalStore(
    subscribe,
    () => {
      const stored = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY)

      return isColorScheme(stored) ? stored : defaultColorScheme
    },
    // The server's drawing and the first one in the browser, before the choice is read.
    () => defaultColorScheme,
  )

  const changeColorScheme = useCallback((next: ColorScheme) => {
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, next)

    for (const listener of listeners) {
      listener()
    }
  }, [])

  useEffect(() => {
    applyColorScheme(colorScheme)

    if (colorScheme !== 'system') {
      return undefined
    }

    const mediaQuery = window.matchMedia(MEDIA_QUERY)
    const handleChange = () => applyColorScheme('system')

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [colorScheme])

  const value = useMemo(
    () => ({
      changeColorScheme,
      colorScheme,
    }),
    [colorScheme, changeColorScheme],
  )

  return (
    <ColorSchemeContext.Provider value={value}>
      {children}
    </ColorSchemeContext.Provider>
  )
}
