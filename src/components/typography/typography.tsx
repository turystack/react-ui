import type { PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'
import { axes } from '@/support/utils'

import type {
  TypographyProps,
  TypographySize,
  TypographySizeResponsive,
} from './typography.types'

/**
 * The error colour is declared as a compound variant because tailwind-merge
 * keeps the last colour it sees: emitted from `variants`, `text-destructive`
 * lands before `variant`'s own colour and is dropped in every combination.
 */
const typographyStyles = tv({
  base: 'typography',
  compoundVariants: [
    {
      class: 'text-destructive',
      destructive: true,
    },
  ],
  defaultVariants: {
    size: 'base',
    variant: 'default',
    weight: 'normal',
  },
  variants: {
    align: {
      center: 'text-center',
      left: 'text-left',
      right: 'text-right',
    },
    balance: {
      true: 'text-balance',
    },
    centered: {
      true: 'mx-auto',
    },
    destructive: {
      true: '',
    },
    /**
     * The theme's monospace face, for an identifier read character by
     * character (a protocol, a delivery code). `font-mono` reads
     * `--font-mono`, so a theme swaps the face without touching the slot.
     */
    mono: {
      true: 'font-mono',
    },
    maxWidth: {
      '2xl': 'max-w-2xl',
      '3xl': 'max-w-3xl',
      '4xl': 'max-w-4xl',
      '5xl': 'max-w-5xl',
      lg: 'max-w-lg',
      md: 'max-w-md',
      sm: 'max-w-sm',
      xl: 'max-w-xl',
      xs: 'max-w-xs',
    },
    /**
     * One line, nothing hidden. `truncate` also stops wrapping, but it clips —
     * the wrong trade for a short label whose every word is the information.
     */
    noWrap: {
      true: 'whitespace-nowrap',
    },
    /**
     * `inherit` sets no font size, so the text takes its container's — a
     * label inside a button or a table cell scales with it.
     */
    size: {
      '2xl': 'text-2xl',
      '3xl': 'text-3xl',
      '4xl': 'text-4xl',
      '5xl': 'text-5xl',
      '6xl': 'text-6xl',
      '7xl': 'text-7xl',
      '8xl': 'text-8xl',
      '9xl': 'text-9xl',
      base: 'typography text-base',
      inherit: '',
      lg: 'text-lg',
      sm: 'text-sm',
      xl: 'text-xl',
      xs: 'text-xs',
    },
    /**
     * One axis per breakpoint, mobile-first, every class written out whole —
     * the convention Grid's `columns` set: Tailwind finds classes by scanning
     * for literal strings, so `\`md:text-${size}\`` would ship a headline that
     * never grows. `size` stays the base axis.
     */
    sizeSm: {
      '2xl': 'sm:text-2xl',
      '3xl': 'sm:text-3xl',
      '4xl': 'sm:text-4xl',
      '5xl': 'sm:text-5xl',
      '6xl': 'sm:text-6xl',
      '7xl': 'sm:text-7xl',
      '8xl': 'sm:text-8xl',
      '9xl': 'sm:text-9xl',
      base: 'sm:text-base',
      lg: 'sm:text-lg',
      sm: 'sm:text-sm',
      xl: 'sm:text-xl',
      xs: 'sm:text-xs',
    },
    sizeMd: {
      '2xl': 'md:text-2xl',
      '3xl': 'md:text-3xl',
      '4xl': 'md:text-4xl',
      '5xl': 'md:text-5xl',
      '6xl': 'md:text-6xl',
      '7xl': 'md:text-7xl',
      '8xl': 'md:text-8xl',
      '9xl': 'md:text-9xl',
      base: 'md:text-base',
      lg: 'md:text-lg',
      sm: 'md:text-sm',
      xl: 'md:text-xl',
      xs: 'md:text-xs',
    },
    sizeLg: {
      '2xl': 'lg:text-2xl',
      '3xl': 'lg:text-3xl',
      '4xl': 'lg:text-4xl',
      '5xl': 'lg:text-5xl',
      '6xl': 'lg:text-6xl',
      '7xl': 'lg:text-7xl',
      '8xl': 'lg:text-8xl',
      '9xl': 'lg:text-9xl',
      base: 'lg:text-base',
      lg: 'lg:text-lg',
      sm: 'lg:text-sm',
      xl: 'lg:text-xl',
      xs: 'lg:text-xs',
    },
    sizeXl: {
      '2xl': 'xl:text-2xl',
      '3xl': 'xl:text-3xl',
      '4xl': 'xl:text-4xl',
      '5xl': 'xl:text-5xl',
      '6xl': 'xl:text-6xl',
      '7xl': 'xl:text-7xl',
      '8xl': 'xl:text-8xl',
      '9xl': 'xl:text-9xl',
      base: 'xl:text-base',
      lg: 'xl:text-lg',
      sm: 'xl:text-sm',
      xl: 'xl:text-xl',
      xs: 'xl:text-xs',
    },
    /** Equal-width digits, so figures line up in a column and a KPI does not jitter. */
    tabular: {
      true: 'tabular-nums',
    },
    tracking: {
      normal: 'tracking-normal',
      tight: 'tracking-tight',
      tighter: 'tracking-tighter',
      wide: 'tracking-wide',
      wider: 'tracking-wider',
    },
    truncate: {
      true: 'inline-block max-w-full truncate',
    },
    uppercase: {
      true: 'uppercase',
    },
    /**
     * `inherit` paints nothing, so the colour comes from the container — a
     * menu item's active and hover colour reach a label inside it instead of
     * being overridden by the label's own `text-foreground`.
     */
    variant: {
      default: 'text-foreground',
      inherit: '',
      muted: 'text-muted-foreground',
      /**
       * The theme's brand colour, for the word a headline highlights — the
       * "@handle" in "Welcome back, @handle". `primary` is the token every
       * theme sets for its brand, so the accent follows the theme.
       */
      primary: 'text-primary',
    },
    weight: {
      black: 'font-black',
      bold: 'font-bold',
      extrabold: 'font-extrabold',
      extralight: 'font-extralight',
      inherit: '',
      light: 'font-light',
      medium: 'font-medium',
      normal: 'font-normal',
      semibold: 'font-semibold',
      thin: 'font-thin',
    },
  },
})

/**
 * The single-value form is the object form with only a base, as in Grid. Only
 * the base may be `inherit`; a breakpoint is always a step of the scale.
 */
function toResponsive(
  value: TypographySize | TypographySizeResponsive | undefined,
): Omit<TypographySizeResponsive, 'base'> & { base?: TypographySize } {
  if (value === undefined) {
    return {}
  }
  return typeof value === 'object' ? value : { base: value }
}

function Typography({
  align,
  balance,
  centered,
  component: Component = 'span',
  maxWidth,
  mono,
  noWrap,
  size,
  tabular,
  tracking,
  uppercase,
  variant,
  weight,
  truncate,
  destructive,
  children,
}: PropsWithChildren<TypographyProps>) {
  const sizes = toResponsive(size)

  return (
    <Component
      className={typographyStyles({
        align,
        balance,
        centered,
        destructive,
        maxWidth,
        mono,
        noWrap,
        size: sizes.base,
        sizeLg: sizes.lg,
        sizeMd: sizes.md,
        sizeSm: sizes.sm,
        sizeXl: sizes.xl,
        tabular,
        tracking,
        truncate,
        uppercase,
        variant,
        weight,
      })}
      // data-size names the base (phone) size; the breakpoints are classes.
      {...axes(typographyStyles, {
        size: sizes.base,
        variant,
      })}
      data-testid="typography"
    >
      {children}
    </Component>
  )
}

export { Typography, typographyStyles }
