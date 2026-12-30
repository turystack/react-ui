import { COLOR_SCHEME_STORAGE_KEY } from './color-scheme-provider.constants'
import type { ColorScheme } from './color-scheme-provider.types'

export type ColorSchemeScriptOptions = {
  defaultColorScheme?: ColorScheme // the same one the TuryProvider is given; default system
}

/** Turned into text and run in the page: it may use nothing from this file. */
function paintColorScheme(storageKey: string, defaultColorScheme: string) {
  let scheme = defaultColorScheme

  try {
    const stored = localStorage.getItem(storageKey)

    if (stored === 'dark' || stored === 'light' || stored === 'system') {
      scheme = stored
    }
  } catch {
    // Storage is blocked: the default applies.
  }

  if (scheme === 'system') {
    scheme = matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light'
  }

  document.documentElement.classList.add(scheme)
  document.documentElement.dataset.colorScheme = scheme
}

/**
 * The text of an inline script that puts the person's colour scheme on
 * `<html>` before anything is painted, for a page drawn on a server. It uses
 * no React, so a server layout can call it.
 */
export function colorSchemeScript({
  defaultColorScheme = 'system',
}: ColorSchemeScriptOptions = {}): string {
  const values = [COLOR_SCHEME_STORAGE_KEY, defaultColorScheme]
    // `<` would let a value close the script it is written into.
    .map((value) => JSON.stringify(value).replaceAll('<', '\\u003c'))
    .join(',')

  return `(${paintColorScheme.toString()})(${values})`
}
