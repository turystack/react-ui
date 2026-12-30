import { type PropsWithChildren, useContext, useMemo } from 'react'
import { tv } from 'tailwind-variants'

import { useInView } from '@/internal/use-in-view'

import { RevealGroupContext } from './reveal.context'
import {
  REVEAL_DELAY_MILLISECONDS,
  REVEAL_FAILSAFE,
  REVEAL_HELD,
  REVEAL_SPEED,
  REVEAL_STAGGER_MILLISECONDS,
  REVEAL_TRANSITION,
} from './reveal.shared'
import type { RevealGroupProps, RevealProps } from './reveal.types'

/** A long row does not keep its last item waiting. */
const LAST_STEP = 8

export const styles = tv({
  base: ['reveal-root min-w-0', REVEAL_TRANSITION],
  compoundVariants: [
    {
      class: 'translate-y-5',
      effect: 'up',
      held: true,
    },
    {
      class: '-translate-y-5',
      effect: 'down',
      held: true,
    },
    {
      class: 'translate-x-4',
      effect: 'left',
      held: true,
    },
    {
      class: '-translate-x-4',
      effect: 'right',
      held: true,
    },
    {
      class: 'translate-y-14 scale-[0.94]',
      effect: 'zoom',
      held: true,
    },
  ],
  defaultVariants: {
    effect: 'up',
    speed: 'normal',
  },
  variants: {
    effect: {
      down: '',
      fade: '',
      left: '',
      right: '',
      up: '',
      zoom: '',
    },
    held: {
      false: 'translate-none scale-none opacity-100',
      true: REVEAL_HELD,
    },
    speed: REVEAL_SPEED,
    state: {
      idle: REVEAL_FAILSAFE,
      shown: '',
      waiting: '',
    },
  },
})

/** Content that arrives as the reader scrolls to it, on a public page. */
function RevealRoot({
  children,
  delay = 'none',
  effect = 'up',
  speed,
}: PropsWithChildren<RevealProps>) {
  const group = useContext(RevealGroupContext)
  const { index, ref, state } = useInView<HTMLDivElement>({
    group,
  })
  const wait =
    REVEAL_DELAY_MILLISECONDS[delay] +
    Math.min(index, LAST_STEP) * (group?.step ?? 0)

  return (
    <div
      className={styles({
        effect,
        held: state !== 'shown',
        speed,
        state,
      })}
      data-effect={effect}
      data-state={state}
      data-testid="reveal-root"
      ref={ref}
      style={
        wait > 0
          ? {
              transitionDelay: `${wait}ms`,
            }
          : undefined
      }
    >
      {children}
    </div>
  )
}

/** Plays the Reveals inside it one after the other. Draws nothing of its own. */
function RevealGroup({
  children,
  stagger = 'md',
}: PropsWithChildren<RevealGroupProps>) {
  const group = useMemo(
    () => ({
      step: REVEAL_STAGGER_MILLISECONDS[stagger],
    }),
    [stagger],
  )

  return <RevealGroupContext value={group}>{children}</RevealGroupContext>
}

const Reveal = Object.assign(RevealRoot, {
  Group: RevealGroup,
})

export { Reveal }
