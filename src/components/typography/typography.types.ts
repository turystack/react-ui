/**
 * Typography
 *
 * Polymorphic text component that renders as any HTML text element.
 * Controls font size, weight, variant, and truncation.
 *
 * Behavior:
 * - component prop determines the rendered HTML element (span, p, h1-h6, div)
 * - Size: xs (12px) through 9xl (128px) following Tailwind scale. A preset
 *   is one size at every width; an object is mobile-first per Tailwind
 *   breakpoint, as Grid's `columns` — { base: '2xl', md: '4xl' } is 2xl on a
 *   phone and 4xl from 768px. A breakpoint left out inherits the one below
 *   it, a missing base is `base`, and `data-size` names the base
 * - Weight: thin through black (9 weights)
 * - Variant: default (foreground), muted (text-muted-foreground), primary
 *   (the theme's brand colour, for a highlighted word such as the "@handle"
 *   in a headline) or inherit — no colour of its own, so a label inside a
 *   menu item or a button keeps the active and hover colour its container
 *   paints
 * - weight="inherit" does the same for the weight (an active item's font-medium)
 * - size="inherit" does the same for the font size: no size class, so the text
 *   takes its container's (a label inside a button sized by the button)
 * - Truncate: adds text-overflow ellipsis with overflow-hidden (requires block display)
 * - noWrap: keeps the text on one line without clipping it — for a short label
 *   ("12 members") that must not break in a narrow row
 * - tabular: every digit takes the same width (font-variant-numeric:
 *   tabular-nums), so a column of figures or a KPI that ticks keeps its
 *   digits aligned and does not jitter as the value changes
 * - balance: evens the lines of a headline out, so its last one is not a
 *   single word; for a title of a few lines, not for a paragraph
 * - tracking: the space between letters — tight for a large headline, wide
 *   for a short uppercase label
 * - uppercase: a short label over a title; the text stays as it was written
 *   for a screen reader and a copy
 * - mono: the theme's monospace face (font-mono, read from `--font-mono`)
 *   for a business identifier — a protocol, an order or delivery code, a
 *   plate — so look-alike characters (0/O, 1/l) read apart; a label or a
 *   sentence stays in the sans face
 *
 * Implementation:
 * - Dynamic element via React.createElement or JSX with variable tag
 * - tailwind-variants (tv) for all text properties
 * - <Typography component="h1" size="3xl" weight="bold">Title</Typography>
 * - <Typography component="p" variant="muted" truncate>Long text...</Typography>
 * - <Typography size="inherit" variant="inherit" weight="inherit">Pay</Typography>
 * - <Typography size="2xl" tabular weight="semibold">1.284</Typography>
 * - <Typography mono size="sm">PRT-2026-004821</Typography>
 * - <Typography component="h1" size={{ base: '2xl', md: '4xl' }} weight="bold">
 *     Welcome back, <Typography size="inherit" variant="primary" weight="inherit">@ana</Typography>
 *   </Typography>
 *
 * Dependencies: none (pure CSS utility)
 */

export type TypographySize =
  | 'xs'
  | 'sm'
  | 'base'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'
  | '6xl'
  | '7xl'
  | '8xl'
  | '9xl'
  | 'inherit'

/** One value per Tailwind breakpoint, mobile-first — the shape of Grid's. */
export type TypographyResponsive<T> = {
  base?: T // below 640px, and every width no breakpoint overrides
  sm?: T // from 640px
  md?: T // from 768px
  lg?: T // from 1024px
  xl?: T // from 1280px
}

/** Sizes per breakpoint; `inherit` is a single-value choice, not a step. */
export type TypographySizeResponsive = TypographyResponsive<
  Exclude<TypographySize, 'inherit'>
>

export type TypographyVariant = 'default' | 'muted' | 'primary' | 'inherit'

export type TypographyAlign = 'left' | 'center' | 'right'

export type TypographyMaxWidth =
  | 'xs'
  | 'sm'
  | 'md'
  | 'lg'
  | 'xl'
  | '2xl'
  | '3xl'
  | '4xl'
  | '5xl'

export type TypographyTracking =
  | 'tighter'
  | 'tight'
  | 'normal'
  | 'wide'
  | 'wider'

export type TypographyWeight =
  | 'thin'
  | 'extralight'
  | 'light'
  | 'normal'
  | 'medium'
  | 'semibold'
  | 'bold'
  | 'extrabold'
  | 'black'
  | 'inherit'

export type TypographyComponent =
  | 'span'
  | 'p'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'div'

export type TypographyProps = {
  align?: TypographyAlign // text alignment
  balance?: boolean // evens out the lines of a headline
  centered?: boolean // centers the text block when maxWidth is set
  component?: TypographyComponent // HTML element to render as (polymorphic)
  maxWidth?: TypographyMaxWidth // maximum readable text width
  size?: TypographySize | TypographySizeResponsive // font size preset, or one per breakpoint; inherit keeps the container's
  variant?: TypographyVariant // color: default, muted, primary (brand accent) or inherit
  weight?: TypographyWeight // font weight
  truncate?: boolean // truncates text with ellipsis on overflow
  noWrap?: boolean // keeps the text on one line, without clipping it
  tabular?: boolean // equal-width digits for figures, KPIs and table columns
  mono?: boolean // monospace face (--font-mono) for codes, protocols, ids
  tracking?: TypographyTracking // space between letters
  uppercase?: boolean // drawn in capitals, for a short label
  destructive?: boolean // applies destructive (error) text color
}
