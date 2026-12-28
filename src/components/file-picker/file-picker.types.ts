/**
 * FilePicker
 *
 * The part of picking a file that has nothing to do with what happens next.
 *
 * Behavior:
 * - Click or drop. The same rules apply either way
 * - `accept`, `maxFileSize` and `maxFiles` refuse before the owner ever sees
 *   the file, and everything refused is reported together through `onReject`
 *   — one rejection per file, with the reason, so a caller can say which and
 *   why. `accept` is checked again on a drop, which goes around the native
 *   picker's filter (extension against the name, MIME and `kind/*` against
 *   the declared type)
 * - `description` is the line under the invitation; without it the picker
 *   states its `accept` list there
 * - The drop zone is a button: Tab reaches it, Enter or Space opens the
 *   native picker. `disabled` takes it out of use; `disabledReason` blocks it
 *   the same way and says why — it stays focusable, aria-disabled, described
 *   by the reason a tooltip shows on hover and focus
 * - `size` sets the zone's padding: md (default) or sm, a single compact row
 * - It holds nothing. The owner says how many files it already has through
 *   `count`, so the `maxFiles` rule can be applied here without this knowing
 *   what a file list is
 * - `onSelect` never fires with an empty list
 *
 * Implementation:
 * - It was inside Uploader, where it could only ever end in an upload. Import
 *   needs the same drop zone and the same limits, and needs the File itself —
 *   it reads the rows in the browser and never touches a bucket. Extracting
 *   the picker is what let both exist without one of them lying about its
 *   name: this one only picks, `Uploader` uploads, `Import` imports
 * - <FilePicker accept=".csv" maxFiles={1} onSelect={take} />
 *
 * Dependencies: TuryMessagesProvider, DisabledReason
 */

export type FileRejectionReason = 'accept' | 'maxFiles' | 'maxFileSize'

export type FilePickerSize = 'sm' | 'md'

export type FileRejection = {
  file: File
  reason: FileRejectionReason
}

export type FilePickerProps = {
  accept?: string // the native picker's filter, e.g. `.csv`
  count?: number // files the owner already holds, for the maxFiles rule
  description?: string // line under the invitation; default: the accept list
  disabled?: boolean // takes the zone out of use
  disabledReason?: string // blocks it, stays focusable, tooltip says why
  maxFileSize?: number // in bytes
  maxFiles?: number
  onReject?: (rejections: FileRejection[]) => void // everything refused, at once
  onSelect: (files: File[]) => void // never called with an empty list
  size?: FilePickerSize // zone padding; default md
  testId?: string
}
