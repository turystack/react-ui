/**
 * Modal
 *
 * Centered dialog overlay for focused content, forms, or confirmations.
 * Compound component with an optional Rail, Header (Title + Description), Body,
 * and Footer.
 *
 * Behavior:
 * - Overlay: the shared `bg-overlay` scrim, blurred by `--overlay-blur`,
 *   covering the viewport (50% black in light, 70% in dark)
 * - Content: centered (top-50%, left-50%, translate -50%) with max-height 90vh
 * - `height`: 'auto' (default) grows with the content up to 90vh; 'tall' is a
 *   fixed 85vh and 'full' the viewport less a 1rem margin on each edge. A
 *   fixed height keeps a wizard from jumping as its steps change length
 * - Every height (and `size="full"`) is also capped by the containing block
 *   less 2rem: in an app that is the viewport, so nothing changes; portalled
 *   into a transformed container smaller than the screen (a preview stage)
 *   the popup still fits inside it
 * - Header and footer never shrink: the Body is the only part that scrolls,
 *   so with a fixed height or a rail the header and the actions stay put
 * - Header: optional close button (X icon) and bordered bottom variant
 * - Body: flex-grow with overflow-auto for scrollable content
 * - Footer: flex-reverse layout (primary action on right), optional bordered top
 * - Footer `progress` (0..1): a 3px bar over the footer's top edge whose width
 *   is the fraction, animated as it changes; a progressbar valued 0–100 and
 *   named by `common.progress`. Out-of-range values are clamped
 * - Rail: a column beside the header, body and footer with its own scroll
 *   (14rem wide), at the start by default or at the end with `side="end"`.
 *   It is meant for `<Stepper orientation="vertical">` in a wizard or a list
 *   of ghost `Button`s (`block`, `current="page"` on the open section) in a
 *   settings dialog — not Tabs, which need panels. It renders whatever
 *   it is given — a rail holding one item is the caller's choice to drop. It
 *   does not collapse or move on narrow screens: turystack is a web product
 * - `Modal.Rail.Group label` heads a run of rail items ("Account",
 *   "Workspace"): a <fieldset> (role="group") named by its visible label,
 *   set apart from the group before it
 * - One rail per dialog, written as a direct child of Modal: a second
 *   Modal.Rail is not drawn, and one inside a Fragment or another component
 *   is not lifted. Outside production both are reported on the console
 * - Opening with a rail, focus follows the rail's current item: a settings
 *   rail (a `current` Button) focuses that item; a wizard rail (a Stepper,
 *   `aria-current="step"`) focuses the first tabbable in the body — the field
 *   the step asks for. With no current item it is the body's first tabbable;
 *   never blindly the rail's first item, whose ring would read as a second
 *   selection. Without a rail Base UI's default (the first tabbable) stands.
 *   One rule serves settings and wizards, so there is no `initialFocus` prop
 * - `Modal.Tabs` holds a tab rail in the header, under the title, while the
 *   panels scroll in the body. Write it where the Tabs are, at any depth of the
 *   body — `<Tabs><Modal.Tabs><Tabs.List>…</Tabs.List></Modal.Tabs><Tabs.Content>…`
 *   — so a section that owns its tabs needs nothing from the dialog around it.
 *   The header says it has them (`data-with-tabs`), so a theme that sets its
 *   padding can keep them close to the title.
 *   A line rail sits on the header's own rule; pills and filters keep their
 *   distance from it. Changing tab takes the body back to its top. One per
 *   dialog; without a header it stays where it was written. Modal.Tabs and
 *   Sheet.Tabs are the same piece: what is shown in either writes one of them
 * - Clicking overlay or pressing Escape closes the modal. Over another dialog
 *   it paints its own overlay, so the press closes the one on top, and only it
 * - Closing, it leaves as it was: children, size and height are held until it
 *   is gone, whatever the state that closed it turned into
 * - Focus is trapped within the modal while open
 *
 * Implementation:
 * - Base UI Dialog primitives (Portal, Backdrop, Popup, Close, Title, Description)
 * - Base UI Progress for the footer bar
 * - Animation: zoom from 95%, fade in/out ~200ms
 * - Modal.Header supports nested dot notation: Modal.Header.Title, Modal.Header.Description
 * - A `Modal.Rail` child is lifted out of the children: the popup then lays out
 *   a row of rail and pane, and every other child goes into the pane in order.
 *   The lifting, the rail and the bar live in `modal/modal.shared`, which
 *   Sheet uses too; the slot classes stay `modal-*`
 * - <Modal open={show} onChange={setShow}>
 *     <Modal.Header closable bordered>
 *       <Modal.Header.Title>Edit Profile</Modal.Header.Title>
 *       <Modal.Header.Description>Update your info</Modal.Header.Description>
 *     </Modal.Header>
 *     <Modal.Body>form fields...</Modal.Body>
 *     <Modal.Footer bordered><Button>Save</Button></Modal.Footer>
 *   </Modal>
 * - <Modal height="tall" open={show} onChange={setShow} size="2xl">
 *     <Modal.Rail title="New client">
 *       <Stepper active={step} onActiveChange={setStep} orientation="vertical">…</Stepper>
 *     </Modal.Rail>
 *     <Modal.Header bordered closable>…</Modal.Header>
 *     <Modal.Body>…</Modal.Body>
 *     <Modal.Footer bordered progress={(step + 1) / 3}>…</Modal.Footer>
 *   </Modal>
 *
 * Dependencies: @base-ui/react/dialog, @base-ui/react/progress, Button,
 * @turystack/react-icons (X icon), TuryMessagesProvider (common.close,
 * common.progress), modal/modal.shared and modal/modal.tabs.shared (rail, progress and tabs, shared with Sheet)
 */

import type { ReactNode } from 'react'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full'

export type ModalHeight = 'auto' | 'tall' | 'full'

export type ModalRailSide = 'start' | 'end'

export type ModalProps = {
  open?: boolean // controlled open state
  onChange?: (open: boolean) => void // fires on open/close
  size?: ModalSize // popup size (default: 'md' = max-w-lg)
  height?: ModalHeight // popup height (default: 'auto'; 'tall' = 85vh)
}

export type ModalRailGroupProps = {
  label: ReactNode // visible heading that names the group of rail items
}

/** One rail per dialog, written as a direct child of Modal. */
export type ModalRailProps = {
  title?: ReactNode // heading at the top of the rail
  side?: ModalRailSide // edge the rail sits on (default: 'start')
}

export type ModalHeaderProps = {
  closable?: boolean // shows close button in header
  bordered?: boolean // adds bottom border to header
}

export type ModalHeaderTitleProps = {}

export type ModalHeaderDescriptionProps = {}

/** A Tabs.List (or another row of tabs), as the only child. */
export type ModalTabsProps = {}

export type ModalBodyProps = {}

export type ModalFooterProps = {
  bordered?: boolean // adds top border to footer
  progress?: number // 0..1, a bar over the footer's top edge
}
