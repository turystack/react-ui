/**
 * Uploader
 *
 * The file control of a form that stores files: a drop zone that states its
 * limits before the pick, and one row per file that shows where that file's
 * transfer stands. It never moves a byte — the app signs, transfers and
 * reports back through `items`; the control renders every state and says what
 * the reader asked for through events (UPL-4).
 *
 * Behavior:
 * - Limits come from the contract's file schema (`x-accept`, `x-max-size`,
 *   `maxItems`, `x-min-width`…) and are said under the invitation before
 *   anyone picks: "Accepts PNG or JPEG · Max 5 MB per file · Up to 3 files ·
 *   At least 400 × 400 px". `hideLimits` leaves that line out, so a limit is
 *   only said when a file breaks it (UPL-7)
 * - A pick is checked against the same limits — type (a drop included), size,
 *   count, and an image's pixels read from the file — and every refused file
 *   is listed under the zone with its reason, and reported through `onReject`
 *   once per pick. The next pick, or Dismiss, clears the list. An image whose
 *   size cannot be read passes: the backend re-decides (UPL-3)
 * - `onSelect` hands the accepted files to the app, which adds them to
 *   `items`; nothing shows until it does
 * - One row per item, by status:
 *   selected — name, size, Remove
 *   uploading — determinate progress (indeterminate without `progress`), Cancel
 *   failed — the item's `error` (or "Upload failed"), Retry, Remove; the row
 *     and its file stay
 *   canceled — "Upload canceled", Retry, Remove
 *   saved — "Uploaded", Replace (opens the picker for one file, checked
 *     against the same limits), Remove
 * - `disabledReason` blocks the zone, Retry and Replace and says why (over
 *   quota, no permission); Cancel and Remove stay live, since stopping or
 *   dropping a file never needs room. With `maxFiles` reached the zone is
 *   blocked with "Holds up to N files" and the rows stay usable
 * - The form's submit is the app's: while any item is `uploading`, give it
 *   `disabledReason={messages.uploader.waitForUploads}`, where
 *   `messages` is `useTuryMessages()`
 * - `size` sets the zone: md (default) or sm, a single compact row
 *
 * Implementation:
 * - FilePicker does the type, size and count checks; the image check runs
 *   here, after, so one pick produces one list of rejections
 * - Rows are keyed by the item's `id`, so a row keeps its focus and its
 *   buttons while its status changes
 * - <Uploader accept={['image/png', 'image/jpeg']} items={items} maxFiles={3}
 *     maxSize={5_000_000} onCancel={cancel} onRemove={remove}
 *     onReplace={replace} onRetry={retry} onSelect={add} />
 *
 * Dependencies: FilePicker, Button, Progress, DisabledReason, labels, format
 */

export type UploaderItemStatus =
  | 'selected'
  | 'uploading'
  | 'failed'
  | 'canceled'
  | 'saved'

export type UploaderItem = {
  id: string // the app's id for the file, stable across its states
  name: string // file name shown on the row
  status: UploaderItemStatus // where its transfer stands
  size?: number // in bytes, shown beside the name
  progress?: number // 0–100 while uploading; absent is indeterminate
  error?: string // failed: the reason, already in the reader's words
}

export type UploaderImageBounds = {
  maxHeight?: number // in pixels (`x-max-height`)
  maxWidth?: number // in pixels (`x-max-width`)
  minHeight?: number // in pixels (`x-min-height`)
  minWidth?: number // in pixels (`x-min-width`)
}

export type UploaderRejectionReason =
  | 'accept'
  | 'imageBounds'
  | 'maxFiles'
  | 'maxSize'

export type UploaderImageDimensions = {
  height: number
  width: number
}

export type UploaderRejection = {
  file: File // the file that was turned away
  reason: UploaderRejectionReason // which limit turned it away
  dimensions?: UploaderImageDimensions // imageBounds: what the image measured
}

export type UploaderSize = 'sm' | 'md'

export type UploaderProps = {
  items: UploaderItem[] // every file the control shows, owned by the app
  onSelect: (files: File[]) => void // accepted files of one pick, never empty
  onCancel: (id: string) => void // Cancel on an uploading row
  onRetry: (id: string) => void // Retry on a failed or canceled row
  onReplace: (id: string, file: File) => void // a checked file for a saved row
  onRemove: (id: string) => void // Remove on any row but an uploading one
  onReject?: (rejections: UploaderRejection[]) => void // refused files of one pick
  accept?: string[] // MIME types or extensions (`x-accept`)
  maxSize?: number // per file, in bytes (`x-max-size`)
  maxFiles?: number // rows the control holds (`maxItems`)
  imageBounds?: UploaderImageBounds // pixel bounds of an image field
  hideLimits?: boolean // leaves the limits line out; refusals still say why
  disabledReason?: string // blocks picking, Retry, Replace; tooltip says why
  size?: UploaderSize // drop zone size; default md
}
