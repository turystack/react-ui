import type { PropsWithChildren } from 'react'

import type { ColorScheme } from '@/components/color-scheme-provider/color-scheme-provider.types'
import type { ComponentDefaults } from '@/components/component-defaults-provider/component-defaults-provider.types'
import type { FormatDefaults } from '@/components/format-provider/format-provider.types'
import type { NavigationAdapter } from '@/components/navigation-provider/navigation-provider.types'
import type { PortalContainer } from '@/components/portal-provider/portal-provider.types'
import type { PartialTuryMessages } from '@/components/tury-messages-provider/tury-messages-provider.types'

export type TuryProviderProps = PropsWithChildren<{
  defaultColorScheme?: ColorScheme
  defaults?: ComponentDefaults // per-component default props, usually the theme's `<theme>/defaults`
  format?: FormatDefaults
  messages?: PartialTuryMessages
  navigation?: NavigationAdapter // the router every internal link the library renders follows
  portalContainer?: PortalContainer
}>
