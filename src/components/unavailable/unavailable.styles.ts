import { tv } from 'tailwind-variants'

export const styles = tv({
  defaultVariants: {
    size: 'md',
    variant: 'outlined',
  },
  slots: {
    // A flex row so the card fills the cell it is given: three side by side
    // in a grid stood at three heights.
    root: 'unavailable flex w-full min-w-0',
  },
  variants: {
    // The look of each size and edge is EmptyState's; the axes exist here so
    // a theme can reach the denied card apart from every other empty state.
    size: {
      lg: {},
      md: {},
      sm: {},
    },
    variant: {
      outlined: {},
      plain: {},
    },
  },
})

/** The edge each variant hands to the EmptyState it composes. */
export const EDGE = {
  outlined: 'dashed',
  plain: 'none',
} as const
