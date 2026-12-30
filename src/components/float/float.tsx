import type { PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'

import type { FloatProps } from './float.types'

export const styles = tv({
  base: 'float-root min-w-0 motion-reduce:animate-none',
  defaultVariants: {
    delay: 'none',
    distance: 'md',
    speed: 'normal',
  },
  variants: {
    delay: {
      lg: '[animation-delay:-4s]',
      md: '[animation-delay:-2s]',
      none: '',
      sm: '[animation-delay:-1s]',
    },
    distance: {
      lg: '[--float-distance:12px]',
      md: '[--float-distance:6px]',
      sm: '[--float-distance:4px]',
    },
    speed: {
      fast: 'animate-[float-drift_4s_ease-in-out_infinite]',
      normal: 'animate-[float-drift_6s_ease-in-out_infinite]',
      slow: 'animate-[float-drift_9s_ease-in-out_infinite]',
    },
  },
})

/** An illustration that hovers, on a public page. */
export function Float({
  children,
  delay,
  distance,
  speed,
}: PropsWithChildren<FloatProps>) {
  return (
    <div
      className={styles({
        delay,
        distance,
        speed,
      })}
      data-testid="float-root"
    >
      {children}
    </div>
  )
}
