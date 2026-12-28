/**
 * Lightbox
 *
 * A full-screen viewer for images: a gallery the reader steps through and
 * zooms into, or a before/after comparison of two photos of the same thing.
 * The thumbnails that open it are the caller's (a Grid of Images, a table
 * cell); the Lightbox is only the viewer.
 *
 * Behavior:
 * - Controlled: in gallery mode `openImageId` is the image on screen and
 *   `null` keeps it closed; every move (previous, next, close) is reported
 *   through `onOpenChange` with the next id, or `null` on close. An id that is
 *   not in `images` renders nothing, so a stale id never opens a blank viewer.
 *   Compare mode opens with `open` and reports `onOpenChange(boolean)`
 * - `label` names the dialog ("Fotos da vistoria"); the caption, when the
 *   image has one, is its description and sits under the image
 * - Previous and next are buttons beside the image and the ← → keys from
 *   anywhere in the viewer. They wrap around at the ends: a disabled arrow
 *   under the reader's focus would drop focus out of the dialog. With one
 *   image the arrows and the counter are not drawn
 * - The counter reads "3 of 8" in the reader's language (react-i18n
 *   `lightbox.counter`)
 * - Zoom from 100% to 400%: the − and + buttons and the − + keys step by
 *   half; the wheel and a two-finger pinch zoom around the pointer;
 *   double-click toggles 200% at the point clicked and back; 0 or the reset
 *   button returns to 100%. A zoom button at its limit stays focusable and
 *   says why it is blocked (Button `disabledReason`)
 * - Zoomed in, dragging pans the image, held inside the stage so an edge of
 *   the photo never leaves empty space beyond it. A new image opens at 100%
 * - Escape and the close button close; the focus is trapped inside while it
 *   is open, lands on the close button, and returns to whatever opened it
 * - The image before and after the current one are preloaded, so stepping
 *   through the gallery does not wait on the network
 * - Compare mode shows `beforeImageId` and `afterImageId` from `images`.
 *   `layout="slider"` (default) stacks them with a draggable divider: the
 *   before photo on the left of it, the after on the right. The divider is a
 *   slider (role="slider", 0–100) moved by dragging or by ← → Home End, and
 *   reads its position aloud. `layout="side-by-side"` puts them in two
 *   columns. Both photos are labelled Before and After, and the zoom and pan
 *   move both at once, so the same detail is inspected in each
 * - Reduced motion: the open/close fade and the zoom easing are dropped
 *
 * Implementation:
 * - Base UI Dialog (Portal, Backdrop, Popup, Close, Description), the same
 *   base as Modal; the compare divider is a Base UI Slider
 * - The zoom and pan are one transform on the image, in state keyed by the
 *   image shown, so opening another image starts at 100% without an effect
 * - Neighbours are preloaded with react-dom's `preload`
 * - <Lightbox
 *     images={photos}
 *     label="Fotos do quarto"
 *     onOpenChange={setOpenPhotoId}
 *     openImageId={openPhotoId}
 *   />
 * - <Lightbox
 *     afterImageId="after"
 *     beforeImageId="before"
 *     images={inspectionPhotos}
 *     label="Vistoria da parede"
 *     layout="side-by-side"
 *     mode="compare"
 *     onOpenChange={setComparing}
 *     open={comparing}
 *   />
 *
 * Dependencies: @base-ui/react/dialog, @base-ui/react/slider, Button,
 * @turystack/react-icons, react-i18n (lightbox.*, common.close)
 */

export type LightboxImage = {
  id: string // stable key, used by openImageId and the compare ids
  src: string // the file's URL
  alt: string // what the image shows
  caption?: string // shown under the image; describes the dialog
}

export type LightboxMode = 'gallery' | 'compare'

export type LightboxCompareLayout = 'slider' | 'side-by-side'

type LightboxBaseProps = {
  images: LightboxImage[] // every image the viewer can show
  label: string // names the dialog
}

export type LightboxGalleryProps = LightboxBaseProps & {
  mode?: 'gallery' // step through the images (default)
  openImageId: string | null // the image shown; null keeps it closed
  onOpenChange: (imageId: string | null) => void // next image id, or null on close
}

export type LightboxCompareProps = LightboxBaseProps & {
  mode: 'compare' // two images of the same thing, compared
  beforeImageId: string // id of the before image
  afterImageId: string // id of the after image
  layout?: LightboxCompareLayout // default slider
  open: boolean // shows the comparison
  onOpenChange: (open: boolean) => void // false on close
}

export type LightboxProps = LightboxGalleryProps | LightboxCompareProps
