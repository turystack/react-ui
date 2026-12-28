import { useContext } from 'react'

import { ComponentDefaultsContext } from './component-defaults-provider.context'
import type {
  ComponentDefaults,
  ComponentDefaultsName,
} from './component-defaults-provider.types'

/**
 * A component's props with the defaults its providers name filled in.
 *
 * The one call every defaulted component makes, first in its body. A prop the
 * caller passed — `false` and `null` included — always wins; only a prop left
 * `undefined` takes the default.
 */
export function useComponentDefaults<
  Name extends ComponentDefaultsName,
  Props extends object & NonNullable<ComponentDefaults[Name]>,
>(name: Name, props: Props): Props {
  const defaults = useContext(ComponentDefaultsContext)[name]

  if (!defaults) {
    return props
  }

  let resolved: Props | undefined
  for (const [key, value] of Object.entries(defaults)) {
    if (value !== undefined && props[key as keyof Props] === undefined) {
      resolved ??= {
        ...props,
      }
      resolved[key as keyof Props] = value as Props[keyof Props]
    }
  }

  return resolved ?? props
}
