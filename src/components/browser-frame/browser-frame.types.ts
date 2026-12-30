/**
 * BrowserFrame
 *
 * A browser window around a web page: the bar with its three buttons and an
 * address. For showing a web product inside another page — a feature on a
 * landing page, a step of a guide. A phone's screen goes in a PhoneFrame.
 *
 * Behavior:
 * - It draws a window, it does not browse: whatever is given as children is the
 *   page, usually an Image of it, edge to edge under the bar
 * - It is as wide as its place and as tall as its content
 * - `address` is what the bar reads, cut with an ellipsis when long; without
 *   it the bar is only the buttons
 * - With `ariaLabel` the window is a region named by it; without it the
 *   content speaks for itself, as a screenshot with its own alt does. The
 *   bar is decoration
 *
 * Implementation:
 * - <BrowserFrame address="console.acme.com" ariaLabel="The orders panel">
 *     <Image alt="Orders of the day, by status" rounded="none" src="/orders.webp" />
 *   </BrowserFrame>
 *
 * Dependencies: none
 */

export type BrowserFrameProps = {
  address?: string // what the address bar reads, e.g. "console.acme.com"
  ariaLabel?: string // accessible name of the window; without it the frame is only a drawing
}
