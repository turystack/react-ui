import { useMemo } from 'react'

import { NavigationContext } from './navigation-provider.context'
import type { NavigationProviderProps } from './navigation-provider.types'

export function NavigationProvider({
  children,
  isInternal,
  navigate,
}: NavigationProviderProps) {
  const value = useMemo(
    () => ({
      isInternal,
      navigate,
    }),
    [isInternal, navigate],
  )

  return <NavigationContext value={value}>{children}</NavigationContext>
}
