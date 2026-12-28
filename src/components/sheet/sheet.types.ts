/**
 * Sheet
 *
 * Slide-out drawer panel from any edge of the viewport.
 * Same compound structure as Modal (an optional Rail, Header, Body, Footer).
 *
 * Behavior:
 * - Side: slides in from right (default), left, top, or bottom
 * - Variant: default fills the edge it slides from; floating sits inset from it,
 *   rounded on every corner, sized to its content — a bar rather than a panel
 * - `height="full"` turns a floating left/right sheet into a panel: it runs
 *   the height of the screen, 1rem away from its edges, at the width of its
 *   `size` whatever it holds, so it does not resize while a record loads. The
 *   other sheets ignore it: a default one already fills its edge
 * - Over another dialog it paints its own backdrop, so an outside press closes
 *   the sheet on top, and only it
 * - Closing, it leaves as it was: children, side and size are held until it is
 *   gone, whatever the state that closed it turned into
 * - `stacked` piles side sheets over one another. Give it to every sheet that
 *   may take part and write the one opened on top inside the one below: each
 *   finds by itself its place, how many are over it and their sizes, at any
 *   depth. A covered sheet steps back until 3rem of its edge clears each sheet
 *   over it, whatever their widths, shrinks a little and darkens, one more
 *   notch per sheet. The page is dimmed once, and a press on the edge that
 *   shows, Escape or the close button closes only the sheet on top
 * - Only open sheets count: one that starts to close stops counting right
 *   away, and takes the stacked sheets inside it along
 * - A pile is made of stacked sheets of one side. A Modal, a Confirm, a sheet
 *   of another side or one without `stacked` is no part of it, and a sheet
 *   opened from inside one of those starts a new pile. A top or bottom sheet
 *   ignores `stacked`; without it nothing changes
 * - `Sheet.Stack` piles stacked sheets that cannot be nested, such as a page's
 *   own and those an app shell opens over any page: wrap what holds them all.
 *   The last one to open goes on top
 * - Modal by default: focus is trapped, the page scroll is locked and a backdrop
 *   (the shared blurred `bg-overlay` scrim) covers what is behind. `modal={false}` renders no backdrop and leaves the
 *   page usable, which is what a surface that comments on the page below it
 *   needs — a bulk actions bar, a live filter summary
 * - `dismissible={false}` refuses to close on an outside press, for a sheet
 *   whose whole job is to survive clicks on the page behind it
 * - Width (left/right sides): 75% of the viewport below `sm`, then capped by
 *   `size` — none keeps `max-w-sm`; sm/md/lg/xl/2xl are `max-w-md` … `6xl`
 * - `size="full"` covers the screen along the sheet's axis at every width:
 *   the whole width of a left/right sheet, the whole height of a top/bottom
 *   one (a floating sheet keeps its 1rem inset). Meant for a public page's
 *   navigation menu on a phone, opened by a menu button the page shows there
 * - Header and footer never shrink: the Body is the only part that scrolls, so
 *   a long form keeps its title and its actions in view. Top/bottom sheets
 *   stop at the viewport less 1rem and scroll their body inside that. Every
 *   cap is also the containing block's: portalled into a transformed
 *   container smaller than the screen, the sheet still fits inside it
 * - Header: optional close button (named by `common.close`) and bordered bottom
 * - Footer: flex-reverse layout (primary action on the right), optional
 *   bordered top
 * - Footer `progress` (0..1): a 3px bar over the footer's top edge whose width
 *   is the fraction, animated as it changes; a progressbar valued 0–100 and
 *   named by `common.progress`. Out-of-range values are clamped
 * - Rail: a column beside the header, body and footer with its own scroll
 *   (14rem wide), at the start by default or at the end with `side="end"`.
 *   Meant for `<Stepper orientation="vertical">` in a wizard or a list of
 *   ghost `Button`s (`block`, `current="page"`) in a settings sheet — not
 *   Tabs, which need panels. Its `side` is the reading edge of the sheet, not
 *   the sheet's own `side`: a right sheet's rail starts on its left. On a
 *   top or bottom sheet it is the same column, beside a pane that is the full
 *   width of the bar — accepted rather than refused by the types, because it
 *   works (a wide filter bar with a section list) and a row of steps there
 *   would be a Stepper in the Body, not a rail. The rail takes 14rem from the
 *   pane: give a side sheet with a rail `size="lg"` or wider, or the pane is
 *   left 10rem. It does not collapse on narrow screens: turystack is web only
 * - `Sheet.Rail.Group label` heads a run of rail items ("Account",
 *   "Workspace"): a <fieldset> (role="group") named by its visible label,
 *   set apart from the group before it
 * - One rail per dialog, written as a direct child of Sheet: a second
 *   Sheet.Rail is not drawn, and one inside a Fragment or another component
 *   is not lifted. Outside production both are reported on the console
 * - Opening with a rail, focus follows the rail's current item: a settings
 *   rail (a `current` Button) focuses that item; a wizard rail (a Stepper,
 *   `aria-current="step"`) focuses the first tabbable in the body — the field
 *   the step asks for. With no current item it is the body's first tabbable;
 *   never blindly the rail's first item, whose ring would read as a second
 *   selection. Without a rail Base UI's default (the first tabbable) stands.
 *   One rule serves settings and wizards, so there is no `initialFocus` prop
 * - `Sheet.Tabs` holds a tab rail in the header, under the title, while the
 *   panels scroll in the body. Write it where the Tabs are, at any depth of the
 *   body — `<Tabs><Sheet.Tabs><Tabs.List>…</Tabs.List></Sheet.Tabs><Tabs.Content>…`
 *   — so a section that owns its tabs needs nothing from the dialog around it.
 *   The header says it has them (`data-with-tabs`), so a theme that sets its
 *   padding can keep them close to the title.
 *   A line rail sits on the header's own rule; pills and filters keep their
 *   distance from it. Changing tab takes the body back to its top. One per
 *   dialog; without a header it stays where it was written. Modal.Tabs and
 *   Sheet.Tabs are the same piece: what is shown in either writes one of them
 * - Clicking overlay or pressing Escape closes the sheet
 *
 * Implementation:
 * - Base UI Dialog primitives (Portal, Backdrop, Popup, Close, Title,
 *   Description); slide and fade over 200ms through the starting/ending styles
 * - Base UI Progress for the footer bar
 * - Sheet.Header supports nested dot notation: Sheet.Header.Title, Sheet.Header.Description
 * - A `Sheet.Rail` child is lifted out of the children: the popup then lays
 *   out a row of rail and pane, and every other child goes into the pane in
 *   order; an end rail follows the pane in the DOM. The lifting, the rail and
 *   the bar are Modal's, shared through `modal/modal.shared`; the slot
 *   classes are Sheet's own (`sheet-layout`, `sheet-rail`,
 *   `sheet-footer-progress`…)
 * - <Sheet dismissible={false} modal={false} side="bottom" variant="floating">
 * - <Sheet open={show} side="right" onChange={setShow}>
 *     <Sheet.Header closable bordered>
 *       <Sheet.Header.Title>Filters</Sheet.Header.Title>
 *     </Sheet.Header>
 *     <Sheet.Body>filter controls...</Sheet.Body>
 *     <Sheet.Footer bordered><Button>Apply</Button></Sheet.Footer>
 *   </Sheet>
 * - <Sheet open={order} onChange={setOrder} stacked variant="floating">
 *     <Sheet.Body>
 *       <Sheet open={customer} onChange={setCustomer} stacked variant="floating">…</Sheet>
 *     </Sheet.Body>
 *   </Sheet>
 * - <Sheet.Stack><Page /><RecordPanels /></Sheet.Stack>
 * - <Sheet open={menuOpen} onChange={setMenuOpen} side="right" size="full">
 * - <Sheet open={show} onChange={setShow} size="lg">
 *     <Sheet.Rail title="New client">
 *       <Stepper active={step} onActiveChange={setStep} orientation="vertical">…</Stepper>
 *     </Sheet.Rail>
 *     <Sheet.Header bordered closable>…</Sheet.Header>
 *     <Sheet.Body>…</Sheet.Body>
 *     <Sheet.Footer bordered progress={(step + 1) / 3}>…</Sheet.Footer>
 *   </Sheet>
 *
 * Dependencies: @base-ui/react/dialog, @base-ui/react/progress, Button,
 * @turystack/react-icons (X icon), TuryMessagesProvider (common.close,
 * common.progress), modal/modal.shared and modal/modal.tabs.shared (rail, progress and tabs, shared with
 * Modal)
 */

import type { ReactNode } from 'react'

export type SheetSide = 'top' | 'right' | 'bottom' | 'left'

export type SheetSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'

export type SheetVariant = 'default' | 'floating'

export type SheetHeight = 'auto' | 'full'

export type SheetRailSide = 'start' | 'end'

export type SheetProps = {
  open?: boolean // controlled open state
  side?: SheetSide // which side the sheet slides from
  size?: SheetSize // side sheet's max width; full covers the screen
  variant?: SheetVariant // default fills the edge; floating sits inset and rounded
  height?: SheetHeight // floating side sheet only; full runs the screen's height, default auto
  stacked?: boolean // side sheets only; piles with the stacked ones around and inside it, default false
  modal?: boolean // false drops the backdrop, page stays usable; default true
  dismissible?: boolean // default true; false refuses to close on an outside press
  onChange?: (open: boolean) => void // fires on open/close
}

/** Piles the stacked sheets inside it, nested or side by side. */
export type SheetStackProps = {}

export type SheetRailGroupProps = {
  label: ReactNode // visible heading that names the group of rail items
}

/** One rail per dialog, written as a direct child of Sheet. */
export type SheetRailProps = {
  title?: ReactNode // heading at the top of the rail
  side?: SheetRailSide // edge the rail sits on (default: 'start')
}

export type SheetHeaderProps = {
  closable?: boolean // shows close button
  bordered?: boolean // adds bottom border
}

export type SheetTitleProps = {}

export type SheetDescriptionProps = {}

/** A Tabs.List (or another row of tabs), as the only child. */
export type SheetTabsProps = {}

export type SheetBodyProps = {
  minHeight?: string | number // minimum body height
}

export type SheetFooterProps = {
  bordered?: boolean // adds top border
  progress?: number // 0..1, a bar over the footer's top edge
}
