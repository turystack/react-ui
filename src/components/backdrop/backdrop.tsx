import type { PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'

import { axes } from '@/support/utils'

import type { BackdropProps } from './backdrop.types'

export const styles = tv({
  defaultVariants: {
    intensity: 'md',
    placement: 'top',
  },
  slots: {
    decoration: [
      'backdrop-decoration pointer-events-none absolute inset-0 -z-1 overflow-hidden',
      '[mask-image:linear-gradient(to_bottom,black_60%,transparent)]',
    ],
    root: [
      'backdrop-root relative isolate w-full overflow-hidden',
      '[--backdrop-glow:color-mix(in_oklab,var(--primary)_var(--backdrop-strength),transparent)]',
    ],
  },
  variants: {
    intensity: {
      lg: {
        root: '[--backdrop-strength:32%]',
      },
      md: {
        root: '[--backdrop-strength:18%]',
      },
      none: {
        root: '[--backdrop-strength:0%]',
      },
      sm: {
        root: '[--backdrop-strength:10%]',
      },
    },
    placement: {
      bottom: {
        root: 'bg-[radial-gradient(60rem_28rem_at_50%_100%,var(--backdrop-glow),transparent)]',
      },
      center: {
        root: 'bg-[radial-gradient(60rem_28rem_at_50%_50%,var(--backdrop-glow),transparent)]',
      },
      top: {
        root: 'bg-[radial-gradient(60rem_28rem_at_50%_0%,var(--backdrop-glow),transparent)]',
      },
    },
  },
})

/** The light behind a band of a public page, and what is drawn in it. */
export function Backdrop({
  children,
  decoration,
  intensity,
  placement,
}: PropsWithChildren<BackdropProps>) {
  const slots = styles({
    intensity,
    placement,
  })

  return (
    <div
      className={slots.root()}
      data-testid="backdrop-root"
      {...axes(styles, {
        intensity,
        placement,
      })}
    >
      {decoration ? (
        <div
          aria-hidden="true"
          className={slots.decoration()}
          data-testid="backdrop-decoration"
        >
          {decoration}
        </div>
      ) : null}
      {children}
    </div>
  )
}
