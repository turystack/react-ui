import { ColorSchemeProvider } from '@/components/color-scheme-provider'
import { ComponentDefaultsProvider } from '@/components/component-defaults-provider'
import { FormatProvider } from '@/components/format-provider'
import { NavigationProvider } from '@/components/navigation-provider'
import { PortalProvider } from '@/components/portal-provider'
import { Toast } from '@/components/toast'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import type { TuryProviderProps } from './tury-provider.types'

/**
 * Composes the library's providers and mounts the toaster.
 *
 * It owns no state of its own: each concern has its own provider, and this is
 * the one call an application makes to get all of them in the right order. An
 * app that needs finer control — a subtree in another language, overlays
 * mounted somewhere else — reaches for the individual providers instead.
 */
export function TuryProvider({
  children,
  defaultColorScheme,
  defaults,
  format,
  messages,
  navigation,
  portalContainer,
}: TuryProviderProps) {
  return (
    <PortalProvider container={portalContainer}>
      <TuryMessagesProvider messages={messages}>
        <FormatProvider format={format}>
          <ColorSchemeProvider defaultColorScheme={defaultColorScheme}>
            <ComponentDefaultsProvider defaults={defaults}>
              <NavigationProvider
                isInternal={navigation?.isInternal}
                navigate={navigation?.navigate}
              >
                {children}
                <Toast />
              </NavigationProvider>
            </ComponentDefaultsProvider>
          </ColorSchemeProvider>
        </FormatProvider>
      </TuryMessagesProvider>
    </PortalProvider>
  )
}
