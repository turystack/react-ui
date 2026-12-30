/**
 * Backdrop
 *
 * The light behind a band of a public page: the hero, the closing call to
 * action. A management screen has none.
 *
 * Behavior:
 * - The glow is the theme's primary colour, spread from `placement`
 * - `intensity` is how strong it is. Text over the strongest still has to be
 *   measured against it (4.5:1)
 * - `decoration` is a drawing of the product's own behind the content — a
 *   canvas, an illustration — filling the band, clipped by it, faded at the
 *   bottom, out of reach of the pointer and of assistive technology
 * - `intensity="none"` leaves only the decoration
 * - It clips what leaves it, so a menu or a tooltip inside has to be portalled,
 *   as the library's are
 *
 * Implementation:
 * - A background gradient, no blur filter: nothing to repaint on scroll
 * - <Backdrop placement="bottom"><Container>…</Container></Backdrop>
 * - <Backdrop decoration={<Waves />} intensity="none">…</Backdrop>
 *
 * Dependencies: none
 */

export type BackdropIntensity = 'none' | 'sm' | 'md' | 'lg'

export type BackdropPlacement = 'top' | 'center' | 'bottom'

export type BackdropProps = {
  decoration?: React.ReactNode // a drawing behind the content, hidden from assistive technology
  intensity?: BackdropIntensity // how strong the glow is; default md
  placement?: BackdropPlacement // where the glow comes from; default top
}
