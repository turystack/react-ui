/**
 * LayoutSkeleton
 *
 * The outline of an application while its code is on the way: the shell a page
 * will land in — rail, header, the start of a page — in grey boxes, at the
 * sizes `Layout` gives them.
 *
 * Behavior:
 * - `layout` picks the arrangement: `sidebar` is a rail beside a header and a
 *   page, `split` a centred column beside a brand pane, `centered` the column
 *   alone
 * - It is still: no pulse, no brand, no words. It says where things will be,
 *   not that something is loading
 * - Hidden from assistive technology and out of the tab order: there is
 *   nothing in it to read or reach
 *
 * Implementation:
 * - Built from `Layout` itself, so a theme that moves the rail or the header
 *   moves the outline with it
 * - To show it before the app's scripts arrive, do not render it: hand it to
 *   the build. `renderLayoutSkeleton`, from
 *   `@turystack/react-ui/layout-skeleton`, answers its HTML, and `webBuild` of
 *   `@turystack/frontend-config/vite` writes that into `index.html`
 *
 * Dependencies: Layout
 */

export type LayoutSkeletonLayout = 'centered' | 'sidebar' | 'split'

export type LayoutSkeletonProps = {
  layout: LayoutSkeletonLayout // the arrangement the page will land in
}
