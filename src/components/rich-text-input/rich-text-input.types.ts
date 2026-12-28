/**
 * RichTextInput
 *
 * A field for a formatted text: a product description, an exchange policy, the
 * terms of a shop. What it delivers is Markdown, which RichText reads.
 *
 * Behavior:
 * - value is a Markdown string, never HTML: a text written before the editor
 *   existed still opens, and any other reader understands what it saves
 * - onChange fires only when the text changes, with the Markdown, or null when
 *   it is emptied. Opening a text delivers nothing, and undoing every change
 *   delivers the very string it started from — so an untouched form is never
 *   dirty and an unchanged text is never saved again
 * - A toolbar at the top, always in reach (the text scrolls under it): undo,
 *   redo, the text style (normal, title 1 to 3), bold, italic, bulleted and
 *   numbered lists, quote, link and divider. Each button has a tooltip with
 *   its shortcut and says whether it is on (aria-pressed)
 * - The toolbar is one tab stop: the arrows move inside it. Alt+F10
 *   goes from the text to it. Ctrl/Cmd+K links the selection
 * - A title or a list takes the lines the selection touches, also when they
 *   are one paragraph with line breaks, as in an older text
 * - Pasted text keeps only what the editor writes: titles, bold, italic,
 *   lists (Word's too), quotes and links. Images, colours, tables and scripts
 *   are left out; the text of a table stays, a cell per line. Plain text is
 *   read as Markdown
 * - A link opens a web page, an email or a phone number; "shop.com" is
 *   completed, anything else is refused with a message
 * - Inside Form.Field the label, description and error reach the text by
 *   themselves. The label always sits above: a toolbar stands where a floating
 *   one would rest
 * - Without fill it grows with the text up to a limit, then scrolls; rows is
 *   its smallest height. With fill it takes the height left in its container:
 *   Modal.Body, Sheet.Body, Flex, Form, Form.Field and Tabs hand it down
 * - The editor is loaded when the first one mounts, behind a skeleton of the
 *   same size. If it cannot be loaded, a plain field takes its place with the
 *   same value, so nobody is kept from writing
 * - readOnly shows the text without the toolbar; it takes focus and can be
 *   selected
 *
 * Implementation:
 * - Tiptap (ProseMirror) in rich-text-input.editor, a chunk of its own reached
 *   only by a dynamic import; nothing else of this package may import it
 * - The Markdown is read by the same code RichText uses (rich-text.utils) and
 *   written by rich-text-input.utils, which reads back every paragraph it
 *   writes before delivering it
 * - <Form.Field label="Exchange policy" error={errors.policy}>
 *     <RichTextInput value={policy} onChange={setPolicy} rows={10} />
 *   </Form.Field>
 * - <RichTextInput ariaLabel="Description" defaultValue={text} fill lang="en" />
 *
 * Dependencies: RichText, Toolbar (Base UI), Tooltip, DropdownMenu, Popover,
 * Form
 */

import type { InputSize } from '@/components/input/input.types'

/** What a ref to the field reaches: its text area is the engine's own. */
export type RichTextInputHandle = {
  focus: () => void
}

export type RichTextInputProps = {
  id?: string // id of the text area
  name?: string // submits the Markdown with a native form
  placeholder?: string // hint shown while the text is empty
  ariaLabel?: string // accessible name when no visible label exists
  'aria-invalid'?: boolean // marks the field invalid (form validation wiring)
  'aria-describedby'?: string // id(s) of the description/error element
  'data-testid'?: string // testing handle for the text area; defaults to "rich-text-input-content"
  autoFocus?: boolean // puts the cursor at the end of the text on mount
  rows?: number // minimum visible text lines; default 6
  fill?: boolean // takes the height left in its container
  required?: boolean // tells assistive technology the text is required
  readOnly?: boolean // the text can be selected but not edited; no toolbar
  disabled?: boolean // prevents interaction
  value?: string | null // controlled Markdown
  defaultValue?: string | null // uncontrolled initial Markdown
  size?: InputSize // text size and padding (matches Input sizes)
  lang?: string // language of the text, for the spelling and the screen reader
  onChange?: (value: string | null) => void // fires with the Markdown, null when emptied
  onBlur?: () => void // fires when focus leaves the field, toolbar included
  onFocus?: () => void // fires when focus enters the field
  ref?: React.Ref<RichTextInputHandle> // focuses the text, for a form that goes to its first error
}
