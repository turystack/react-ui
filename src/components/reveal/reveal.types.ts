/**
 * Reveal
 *
 * Content that arrives as the reader scrolls to it. For a public page — a
 * landing page, a report — where the rhythm of the sections is part of the
 * reading; a management screen shows its data at once and does not use it.
 *
 * Behavior:
 * - Plays once, when a fifth of the content (or of the screen, for content
 *   taller than it) is in view, and never hides it again
 * - `effect` is where it comes from: up (default), down, left, right, zoom
 *   (rises a longer way with a slight scale, for a phone or a window) or fade
 * - `delay` and `speed` are steps, not milliseconds
 * - `Reveal.Group` staggers the Reveals inside it, at any depth: those that
 *   come into view in the same moment play one after the other, in reading
 *   order, and a row reached later starts its own sequence
 * - The content is in the HTML the server sends, and is never held back by the
 *   animation: with reduced motion, with scripts off and on paper it is simply
 *   there, and it shows by itself if the scripts take more than 4s
 * - It is a block in the flow: in a Grid cell it stretches, so a Card with
 *   `height="full"` inside it still fills the row
 *
 * Implementation:
 * - One IntersectionObserver for the page, CSS transitions, no dependency
 * - <Reveal><Card>…</Card></Reveal>
 * - <Reveal.Group stagger="md">
 *     <Grid columns={3}>{plans.map((plan) => <Reveal key={plan.id}>…</Reveal>)}</Grid>
 *   </Reveal.Group>
 *
 * Dependencies: none
 */

export type RevealEffect = 'fade' | 'up' | 'down' | 'left' | 'right' | 'zoom'

export type RevealDelay = 'none' | 'sm' | 'md' | 'lg' | 'xl'

export type RevealSpeed = 'fast' | 'normal' | 'slow'

export type RevealStagger = 'sm' | 'md' | 'lg'

export type RevealProps = {
  delay?: RevealDelay // wait before it plays: 0, 100, 200, 400 or 600ms; default none
  effect?: RevealEffect // where the content comes from; default up
  speed?: RevealSpeed // how long it takes: 400, 800 or 1200ms; default normal
}

export type RevealGroupProps = {
  stagger?: RevealStagger // wait between neighbours: 60, 90 or 150ms; default md
}
