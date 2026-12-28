/** How far the viewer zooms: 100% (the image fitted to the stage) to 400%. */
const LIGHTBOX_ZOOM_MINIMUM = 1
const LIGHTBOX_ZOOM_MAXIMUM = 4
/** What one press of − or + changes. */
const LIGHTBOX_ZOOM_STEP = 0.5
/** Where a double-click on an image at 100% lands. */
const LIGHTBOX_ZOOM_DOUBLE_CLICK = 2

type LightboxPoint = {
  x: number
  y: number
}

type LightboxView = {
  zoom: number
  offset: LightboxPoint
}

/** The box a zoomed image may not leave: the stage and the image fitted in it. */
type LightboxBounds = {
  stageWidth: number
  stageHeight: number
  imageWidth: number
  imageHeight: number
}

const LIGHTBOX_VIEW_FITTED: LightboxView = {
  offset: {
    x: 0,
    y: 0,
  },
  zoom: LIGHTBOX_ZOOM_MINIMUM,
}

function clampZoom(zoom: number) {
  return Math.min(LIGHTBOX_ZOOM_MAXIMUM, Math.max(LIGHTBOX_ZOOM_MINIMUM, zoom))
}

/** One axis of the offset, within ±reach; a reach of 0 is exactly 0, never -0. */
function clampAxis(value: number, reach: number) {
  if (reach === 0) {
    return 0
  }

  return Math.min(reach, Math.max(-reach, value))
}

/**
 * Holds the offset where no edge of the zoomed image pulls away from the
 * stage's edge: on an axis where the scaled image is smaller than the stage
 * it stays centred.
 */
function clampOffset(
  offset: LightboxPoint,
  zoom: number,
  bounds: LightboxBounds,
): LightboxPoint {
  const reachX = Math.max(0, (bounds.imageWidth * zoom - bounds.stageWidth) / 2)
  const reachY = Math.max(
    0,
    (bounds.imageHeight * zoom - bounds.stageHeight) / 2,
  )

  return {
    x: clampAxis(offset.x, reachX),
    y: clampAxis(offset.y, reachY),
  }
}

/**
 * The view after zooming to `nextZoom` with `anchor` — a point measured from
 * the stage's centre — kept where it is on screen. The image is scaled from
 * its centre and then moved by `offset`, so a point `p` of the image sits at
 * `offset + zoom × p`; keeping that fixed while the zoom changes gives the new
 * offset.
 */
function zoomAround(
  view: LightboxView,
  nextZoom: number,
  anchor: LightboxPoint,
  bounds: LightboxBounds,
): LightboxView {
  const zoom = clampZoom(nextZoom)

  if (zoom === LIGHTBOX_ZOOM_MINIMUM) {
    return LIGHTBOX_VIEW_FITTED
  }

  const ratio = zoom / view.zoom
  const offset = {
    x: anchor.x - (anchor.x - view.offset.x) * ratio,
    y: anchor.y - (anchor.y - view.offset.y) * ratio,
  }

  return {
    offset: clampOffset(offset, zoom, bounds),
    zoom,
  }
}

/** The view after a drag of `delta` pixels, still inside the stage. */
function panBy(
  view: LightboxView,
  delta: LightboxPoint,
  bounds: LightboxBounds,
): LightboxView {
  return {
    offset: clampOffset(
      {
        x: view.offset.x + delta.x,
        y: view.offset.y + delta.y,
      },
      view.zoom,
      bounds,
    ),
    zoom: view.zoom,
  }
}

/** The next index stepping by `direction`, wrapping past either end. */
function wrapIndex(index: number, direction: number, total: number) {
  return (((index + direction) % total) + total) % total
}

export type { LightboxBounds, LightboxPoint, LightboxView }
export {
  clampOffset,
  clampZoom,
  LIGHTBOX_VIEW_FITTED,
  LIGHTBOX_ZOOM_DOUBLE_CLICK,
  LIGHTBOX_ZOOM_MAXIMUM,
  LIGHTBOX_ZOOM_MINIMUM,
  LIGHTBOX_ZOOM_STEP,
  panBy,
  wrapIndex,
  zoomAround,
}
