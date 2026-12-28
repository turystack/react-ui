/**
 * PhoneFrame
 *
 * A phone around a screen of an app: metal rim, side buttons, camera and
 * status bar. For showing, on the web, what someone will see on their phone —
 * the preview beside a form, a step of a tour, a feature on a landing page.
 *
 * Behavior:
 * - It draws a phone, it does not emulate one: whatever is given as children
 *   is the screen, and the page's own styles paint it. It is not an iframe,
 *   so breakpoints still follow the window
 * - The screen is 9:19 and scrolls under the status bar when it is longer;
 *   the scrollbar is hidden, as on a phone
 * - Everything is measured in `em` of the frame's own width: given less room
 *   than its `size`, the phone shrinks whole, type included, like a photo of
 *   it. Write what goes inside in `em` too and it shrinks along
 * - `footer` is what the app keeps at the bottom of the screen — a buy button,
 *   a tab bar — on a card surface over the home indicator; without it the
 *   indicator floats over the screen
 * - `statusBar` is the colour of the clock, signal and battery, by what they
 *   sit on: `auto` (default) takes the screen's text colour and follows the
 *   colour scheme; `light` is for a photo or a dark cover, `dark` for a light
 *   one
 * - `size` caps the width: sm (15rem) shares a column with something else,
 *   md (17rem, default), lg (20rem) stands alone
 * - The metal and the glass are the same in every scheme and theme: the phone
 *   is an object in the page. Only its screen is themed
 * - `ariaLabel` is required: the phone is a region named by it, and reads as
 *   its content alone; the frame, the clock and the indicator are decoration
 *
 * Implementation:
 * - A container query unit (`cqi`) sets the font size every part is measured
 *   from, so there is no script and nothing to resize
 * - <PhoneFrame ariaLabel="How it looks in the app" footer={<BuyBar />} statusBar="light">
 *     <Cover /><Details />
 *   </PhoneFrame>
 *
 * Dependencies: none
 */

export type PhoneFrameSize = 'sm' | 'md' | 'lg'

export type PhoneFrameStatusBar = 'auto' | 'light' | 'dark'

export type PhoneFrameProps = {
  ariaLabel: string // accessible name of the screen — what it shows (required)
  footer?: React.ReactNode // held at the bottom of the screen, over the home indicator
  size?: PhoneFrameSize // width it stops at; default md
  statusBar?: PhoneFrameStatusBar // colour of the clock and battery; default auto, the screen's text
}
