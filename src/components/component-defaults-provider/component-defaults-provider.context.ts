import { createContext } from 'react'

import type { ComponentDefaults } from './component-defaults-provider.types'

/**
 * Empty rather than `undefined`: a component with no provider above it simply
 * renders as written.
 */
export const ComponentDefaultsContext = createContext<ComponentDefaults>({})
