/**
 * SignaturePad
 *
 * A field that takes a handwritten signature — a rental agreement, a delivery
 * receipt, the acceptance of terms — drawn with a mouse, a finger or a pen,
 * with a typed name as the way to sign without drawing. No dependency.
 *
 * Behavior:
 * - Pointer events cover mouse, touch and pen alike. One pointer draws at a
 *   time (a second finger is ignored), the canvas captures it so a stroke
 *   that leaves the pad still ends, and `touch-action: none` keeps a finger
 *   from scrolling the page while it signs
 * - Strokes are smoothed with quadratic curves through the midpoints of the
 *   sampled points (coalesced events when the browser offers them); a pen's
 *   pressure widens and narrows the line, mouse and touch draw at one width
 * - The canvas buffer follows the device pixel ratio, so the line is crisp on
 *   any screen. Points are kept, not pixels: a resize repaints them, scaled
 *   down to fit when the pad gets narrower, never stretched
 * - On screen the ink is the theme's foreground, read from the token, so it
 *   reads in light and dark; the exported signature is always dark ink on a
 *   transparent background, whatever the scheme
 * - `onChange` fires when a stroke ends, on undo, on clear, on every keystroke
 *   of the typed name and when the mode changes, with `{ png, svg }` — a PNG
 *   Blob at twice the pad's size and a standalone SVG string — or `null` when
 *   the pad is empty. Nothing fires on mount: an untouched pad is `null`
 * - Undo removes the last stroke; the clear button (`clearable`, default
 *   true, labels.common.clear) wipes both the drawing and the typed name
 * - "Type your name" switches the pad to a name field whose text is shown on
 *   the pad in a script face and exported the same way; "Draw instead"
 *   switches back. The drawing and the name are both kept across switches;
 *   the signature is the one of the mode on screen
 * - `size` sets the pad's height: sm (112px), md (160px, default), lg
 *   (224px); the width fills the container
 * - `disabled` blocks drawing, typing and every button. `disabledReason`
 *   blocks the same way and says why: the pad stays in the tab order as one
 *   stop, aria-disabled, described by the reason, which a tooltip shows on
 *   hover and focus. With both set, the reason wins
 *
 * Accessibility:
 * - The pad is a group named by `label` (required: what signing commits to)
 *   and described by a hint that offers the typed way — a signature cannot be
 *   drawn from the keyboard, so typing the name is the keyboard and screen
 *   reader path, and it is a real input with its own name
 * - A polite status says "Signed" or "Empty" (labels.signaturePad) as the
 *   state changes; the canvas itself is hidden from assistive technology
 * - Inside a Form.Field the group is described by the field's description and
 *   error and marked invalid with its error; the typed-name input is not
 *   wired to the field, so the field's label does not land on it
 *
 * Implementation:
 * - `signature-pad.utils.ts`: the stroke geometry, the canvas painter and the
 *   SVG writer, shared so the screen and both exports draw the same curves
 * - <SignaturePad label="Signature of the tenant" onChange={setSignature} />
 * - <Form.Field error={error} label="Signature"><SignaturePad label="Accept the terms" onChange={setSignature} /></Form.Field>
 *
 * Dependencies: Button, Input, Form (field context), DisabledReason, labels
 */

export type SignaturePadSize = 'sm' | 'md' | 'lg'

export type SignaturePadSignature = {
  png: Blob // dark ink on transparent, at twice the pad's size
  svg: string // the same signature as a standalone SVG document
}

export type SignaturePadProps = {
  label: string // accessible name of the pad — what signing commits to (required)
  onChange: (signature: SignaturePadSignature | null) => void // the signature, or null when empty
  clearable?: boolean // shows the clear button; default true
  size?: SignaturePadSize // pad height; default md
  disabled?: boolean // blocks drawing, typing and the buttons
  disabledReason?: string // blocks it, stays focusable, tooltip says why
}
