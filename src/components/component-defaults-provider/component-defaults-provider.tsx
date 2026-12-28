import { useContext, useMemo } from 'react'

import { ComponentDefaultsContext } from './component-defaults-provider.context'
import type {
  ComponentDefaults,
  ComponentDefaultsProviderProps,
} from './component-defaults-provider.types'

/**
 * Two levels of defaults, merged per component and per prop: what the inner
 * provider names wins, everything else carries through from the outer one.
 */
export function mergeComponentDefaults(
  outer: ComponentDefaults,
  inner: ComponentDefaults | undefined,
): ComponentDefaults {
  if (!inner) {
    return outer
  }
  const merged: Record<string, object | undefined> = {
    ...outer,
  }
  for (const [name, props] of Object.entries(inner)) {
    merged[name] = {
      ...merged[name],
      ...props,
    }
  }
  return merged as ComponentDefaults
}

export function ComponentDefaultsProvider({
  children,
  defaults,
}: ComponentDefaultsProviderProps) {
  const outer = useContext(ComponentDefaultsContext)
  const value = useMemo(
    () => mergeComponentDefaults(outer, defaults),
    [outer, defaults],
  )

  return (
    <ComponentDefaultsContext value={value}>
      {children}
    </ComponentDefaultsContext>
  )
}
