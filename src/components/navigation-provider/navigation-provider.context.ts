import { createContext } from 'react'

import type { NavigationAdapter } from './navigation-provider.types'

/** Empty rather than `undefined`: with no router every link is a plain anchor. */
export const NavigationContext = createContext<NavigationAdapter>({})
