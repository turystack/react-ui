/**
 * FloatingBar
 *
 * The action bar of a page form that scrolls: a detached card near the bottom
 * of the column, with Cancel at the start and the primary action at the end.
 *
 * Behavior:
 * - Always there: it does not depend on a selection. The bar a selection
 *   brings up is BulkActions, another component
 * - Sticky in the normal flow, as the last thing in the form: it is as wide as
 *   its column, reserves its own room at the end of the scroll, and stays
 *   inside the <form>, so a `type="submit"` in it submits
 * - It stacks above the content it scrolls over (z-30) and below the app
 *   chrome (Layout.Footer z-40, Layout.Header z-50)
 * - It pins 16px above the bottom edge, plus the device's safe area, and keeps
 *   that gap at the end of the scroll, so it never covers the last field
 * - A field that takes focus, or an invalid one the browser jumps to, stops
 *   above the bar: while mounted it sets `scroll-padding-bottom` on the nearest
 *   scroll container, follows its own height, and puts the previous value back
 *   when it leaves. Bars that share a container reserve the tallest one
 * - Sticky needs the scroll container to be the page or a scrolling pane: a
 *   parent that clips (Card) holds the bar inside itself, so the bar goes
 *   after the cards, not in one
 * - `label` names the bar as a group; without it the bar adds no role
 * - On a narrow column the sections wrap to a second line
 *
 * Implementation:
 * - A plain <div>, no portal
 * - <FloatingBar leftSection={<Button variant="ghost">Cancel</Button>} rightSection={<Button type="submit">Create</Button>} />
 * - <FloatingBar label="Form actions" rightSection={<Button type="submit">Save</Button>}>Unsaved changes</FloatingBar>
 *
 * Dependencies: none
 */

export type FloatingBarProps = {
  children?: React.ReactNode // the middle, e.g. a short status; takes the free space
  label?: string // accessible name; makes the bar a named group
  leftSection?: React.ReactNode // the start: Cancel
  rightSection?: React.ReactNode // the end: the primary action
}
