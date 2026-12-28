import { Separator as SeparatorPrimitive } from '@base-ui/react/separator'
import { tv } from 'tailwind-variants'

import type { SeparatorProps } from './separator.types'

const separator = tv({
  slots: {
    labelled:
      'separator separator-labelled flex w-full shrink-0 items-center gap-3 text-muted-foreground text-xs',
    half: 'min-w-0 flex-1 border-border',
    rule: 'shrink-0 border-border',
    word: 'shrink-0',
  },
  compoundVariants: [
    {
      class: {
        labelled: 'my-2',
        rule: 'data-horizontal:my-2',
      },
      spacing: 'sm',
    },
    {
      class: {
        labelled: 'my-4',
        rule: 'data-horizontal:my-4',
      },
      spacing: 'md',
    },
    {
      class: {
        labelled: 'my-6',
        rule: 'data-horizontal:my-6',
      },
      spacing: 'lg',
    },
    {
      class: {
        rule: 'mx-2',
      },
      orientation: 'vertical',
      spacing: 'sm',
    },
    {
      class: {
        rule: 'mx-4',
      },
      orientation: 'vertical',
      spacing: 'md',
    },
    {
      class: {
        rule: 'mx-6',
      },
      orientation: 'vertical',
      spacing: 'lg',
    },
  ],
  defaultVariants: {
    line: 'solid',
    orientation: 'horizontal',
    spacing: 'none',
  },
  variants: {
    // Drawn as a border so a dotted line keeps its dots: a 1px background
    // has none to show.
    line: {
      dotted: {
        half: 'border-t-2 border-dotted',
        rule: 'border-dotted data-horizontal:border-t-2 data-vertical:border-l-2',
      },
      solid: {
        half: 'border-t border-solid',
        rule: 'border-solid data-horizontal:border-t data-vertical:border-l',
      },
    },
    orientation: {
      horizontal: {
        rule: 'separator w-full',
      },
      vertical: {
        rule: 'separator self-stretch',
      },
    },
    spacing: {
      lg: {},
      md: {},
      none: {},
      sm: {},
    },
  },
})

function Separator({
  decorative,
  label,
  line = 'solid',
  orientation = 'horizontal',
  spacing = 'none',
}: SeparatorProps) {
  const styles = separator({
    line,
    orientation,
    spacing,
  })

  // A word in the line is only for a horizontal one: the separator is the
  // row, announced once, and its two halves are drawn only.
  if (label !== undefined && orientation === 'horizontal') {
    return (
      <SeparatorPrimitive
        aria-hidden={decorative}
        aria-label={label}
        className={styles.labelled()}
        data-slot="separator"
        data-testid="separator"
        orientation="horizontal"
      >
        <span aria-hidden className={styles.half()} />
        <span className={styles.word()}>{label}</span>
        <span aria-hidden className={styles.half()} />
      </SeparatorPrimitive>
    )
  }

  return (
    <SeparatorPrimitive
      aria-hidden={decorative}
      className={styles.rule()}
      data-slot="separator"
      data-testid="separator"
      orientation={orientation}
    />
  )
}

export { Separator }
