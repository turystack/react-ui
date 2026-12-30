/**
 * Float
 *
 * A picture that hovers: it drifts up and down, slowly and without end. For an
 * illustration on a public page — a phone, a floating card — never for text to
 * read or a control to press, which would move under the reader.
 *
 * Behavior:
 * - `distance` is how far it drifts and `speed` how long a round takes
 * - `delay` starts it further along the way, so neighbours do not move together
 * - Still under reduced motion
 * - Not FloatingBar, which is the action bar of a form
 *
 * Implementation:
 * - A CSS animation on a wrapper; the content keeps its own transforms
 * - <Float delay="md"><PhoneFrame ariaLabel="The home screen">…</PhoneFrame></Float>
 *
 * Dependencies: none
 */

export type FloatDistance = 'sm' | 'md' | 'lg'

export type FloatSpeed = 'fast' | 'normal' | 'slow'

export type FloatDelay = 'none' | 'sm' | 'md' | 'lg'

export type FloatProps = {
  delay?: FloatDelay // how far along it starts: 0, 1, 2 or 4s; default none
  distance?: FloatDistance // how far it drifts: 4, 6 or 12px; default md
  speed?: FloatSpeed // a round takes 4, 6 or 9s; default normal
}
