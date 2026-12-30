import { tv } from 'tailwind-variants'

import {
  REVEAL_DELAY_MILLISECONDS,
  REVEAL_FAILSAFE,
  REVEAL_HELD,
  REVEAL_SPEED,
  REVEAL_STAGGER_MILLISECONDS,
  REVEAL_TRANSITION,
} from '@/components/reveal/reveal.shared'
import { useInView } from '@/internal/use-in-view'

import type { TextRevealProps } from './text-reveal.types'
import { splitWords } from './text-reveal.utils'

export const styles = tv({
  defaultVariants: {
    speed: 'normal',
  },
  slots: {
    root: 'text-reveal-root',
    word: ['text-reveal-word inline-block', REVEAL_TRANSITION],
  },
  variants: {
    held: {
      false: {
        word: 'translate-none opacity-100 filter-none',
      },
      true: {
        word: ['translate-y-2.5 blur-sm', ...REVEAL_HELD],
      },
    },
    speed: {
      fast: {
        word: REVEAL_SPEED.fast,
      },
      normal: {
        word: REVEAL_SPEED.normal,
      },
      slow: {
        word: REVEAL_SPEED.slow,
      },
    },
    state: {
      idle: {
        word: REVEAL_FAILSAFE,
      },
      shown: {},
      waiting: {},
    },
  },
})

/** A headline that arrives word by word, placed inside its Typography. */
export function TextReveal({
  children,
  delay = 'none',
  speed,
  stagger = 'sm',
}: TextRevealProps) {
  const { ref, state } = useInView<HTMLSpanElement>()
  const { root, word } = styles({
    held: state !== 'shown',
    speed,
    state,
  })
  let words = 0

  return (
    <span
      className={root()}
      data-state={state}
      data-testid="text-reveal-root"
      ref={ref}
    >
      {splitWords(children, (text, key) => {
        const wait =
          REVEAL_DELAY_MILLISECONDS[delay] +
          words * REVEAL_STAGGER_MILLISECONDS[stagger]

        words += 1

        return (
          <span
            className={word()}
            data-testid="text-reveal-word"
            key={key}
            style={{
              transitionDelay: `${wait}ms`,
            }}
          >
            {text}
          </span>
        )
      })}
    </span>
  )
}
