import { Dialog } from '@base-ui/react/dialog'
import { Slider as SliderPrimitive } from '@base-ui/react/slider'
import { RotateCcwIcon, ZoomInIcon, ZoomOutIcon } from '@turystack/react-icons'
import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useRef,
  useState,
  type WheelEvent,
} from 'react'
import { preload } from 'react-dom'

import { Button } from '@/components/button'
import { usePortalContainer } from '@/components/portal-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { ChevronLeft, ChevronRight, X } from '@/internal/icons'
import { axes } from '@/support/utils'

import { styles } from './lightbox.styles'
import type {
  LightboxCompareLayout,
  LightboxCompareProps,
  LightboxGalleryProps,
  LightboxImage,
  LightboxMode,
  LightboxProps,
} from './lightbox.types'
import {
  LIGHTBOX_VIEW_FITTED,
  LIGHTBOX_ZOOM_DOUBLE_CLICK,
  LIGHTBOX_ZOOM_MAXIMUM,
  LIGHTBOX_ZOOM_MINIMUM,
  LIGHTBOX_ZOOM_STEP,
  type LightboxBounds,
  type LightboxPoint,
  type LightboxView,
  panBy,
  wrapIndex,
  zoomAround,
} from './lightbox.utils'

/** The transform that draws a view: moved by its offset, scaled from the centre. */
function transformOf(view: LightboxView) {
  return `translate3d(${view.offset.x}px, ${view.offset.y}px, 0) scale(${view.zoom})`
}

/** A pointer held on the stage: a finger of a pinch, or the mouse panning. */
type LightboxPointer = LightboxPoint & {
  id: number
}

function withoutPointer(pointers: LightboxPointer[], pointerId: number) {
  return pointers.filter((pointer) => pointer.id !== pointerId)
}

/** Whether an event started on the compare divider, which owns its own drag and keys. */
function isOnDivider(target: EventTarget) {
  if (!(target instanceof Element)) {
    return false
  }

  const thumb = target.closest('[data-lightbox-divider-thumb]')

  return thumb !== null
}

/**
 * Whether an event started on a control over the stage — an arrow, the
 * divider. A pan captured from there would steal the control's click, and a
 * quick double press on next would zoom.
 */
function isOnControl(target: EventTarget) {
  if (!(target instanceof Element)) {
    return false
  }

  const control = target.closest(
    'button, a, input, [data-lightbox-divider-thumb]',
  )

  return control !== null
}

function distanceBetween(points: LightboxPoint[]) {
  const [first, second] = points

  return Math.hypot(second.x - first.x, second.y - first.y)
}

/**
 * Zoom and pan for whatever the stage shows, kept per `viewKey`: the view
 * belongs to one image (or one comparison), so showing another starts fitted
 * without an effect resetting it.
 */
function useLightboxView(viewKey: string) {
  const [keyedView, setKeyedView] = useState({
    key: viewKey,
    view: LIGHTBOX_VIEW_FITTED,
  })
  const [dragging, setDragging] = useState(false)
  const imageRef = useRef<HTMLImageElement>(null)
  const pointers = useRef<LightboxPointer[]>([])
  const pinch = useRef<{
    distance: number
    zoom: number
  } | null>(null)

  const view = keyedView.key === viewKey ? keyedView.view : LIGHTBOX_VIEW_FITTED

  function update(next: (current: LightboxView) => LightboxView) {
    setKeyedView((previous) => ({
      key: viewKey,
      view: next(
        previous.key === viewKey ? previous.view : LIGHTBOX_VIEW_FITTED,
      ),
    }))
  }

  function bounds(): LightboxBounds {
    const image = imageRef.current
    const frame = image?.parentElement

    return {
      imageHeight: image?.offsetHeight ?? 0,
      imageWidth: image?.offsetWidth ?? 0,
      stageHeight: frame?.clientHeight ?? 0,
      stageWidth: frame?.clientWidth ?? 0,
    }
  }

  /** A pointer's place measured from the centre of the frame it is over. */
  function anchorOf(target: EventTarget, clientX: number, clientY: number) {
    const frame =
      (target instanceof Element
        ? target.closest('[data-lightbox-frame]')
        : null) ?? imageRef.current?.parentElement

    if (!frame) {
      return {
        x: 0,
        y: 0,
      }
    }

    const rectangle = frame.getBoundingClientRect()

    return {
      x: clientX - rectangle.left - rectangle.width / 2,
      y: clientY - rectangle.top - rectangle.height / 2,
    }
  }

  function zoomTo(zoom: number, anchor: LightboxPoint = { x: 0, y: 0 }) {
    update((current) => zoomAround(current, zoom, anchor, bounds()))
  }

  function zoomIn() {
    zoomTo(view.zoom + LIGHTBOX_ZOOM_STEP)
  }

  function zoomOut() {
    zoomTo(view.zoom - LIGHTBOX_ZOOM_STEP)
  }

  function reset() {
    update(() => LIGHTBOX_VIEW_FITTED)
  }

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    const anchor = anchorOf(event.target, event.clientX, event.clientY)
    const factor = Math.exp(-event.deltaY * 0.002)

    update((current) =>
      zoomAround(current, current.zoom * factor, anchor, bounds()),
    )
  }

  function onDoubleClick(event: MouseEvent<HTMLDivElement>) {
    if (isOnControl(event.target)) {
      return
    }

    const anchor = anchorOf(event.target, event.clientX, event.clientY)

    update((current) =>
      current.zoom > LIGHTBOX_ZOOM_MINIMUM
        ? LIGHTBOX_VIEW_FITTED
        : zoomAround(current, LIGHTBOX_ZOOM_DOUBLE_CLICK, anchor, bounds()),
    )
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    const onControl = isOnControl(event.target)
    const secondaryButton = event.pointerType === 'mouse' && event.button !== 0

    if (onControl || secondaryButton) {
      return
    }

    event.currentTarget.setPointerCapture?.(event.pointerId)
    pointers.current = [
      ...withoutPointer(pointers.current, event.pointerId),
      {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      },
    ]

    if (pointers.current.length === 2) {
      pinch.current = {
        distance: distanceBetween(pointers.current),
        zoom: view.zoom,
      }
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.find(
      (pointer) => pointer.id === event.pointerId,
    )

    if (!previous) {
      return
    }

    const current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    }
    pointers.current = pointers.current.map((pointer) =>
      pointer.id === event.pointerId ? current : pointer,
    )
    const start = pinch.current

    if (pointers.current.length >= 2 && start) {
      const points = pointers.current
      const middle = {
        x: (points[0].x + points[1].x) / 2,
        y: (points[0].y + points[1].y) / 2,
      }
      const anchor = anchorOf(event.target, middle.x, middle.y)

      update((latest) =>
        zoomAround(
          latest,
          (start.zoom * distanceBetween(points)) / start.distance,
          anchor,
          bounds(),
        ),
      )
      setDragging(true)
      return
    }

    if (view.zoom > LIGHTBOX_ZOOM_MINIMUM) {
      update((latest) =>
        panBy(
          latest,
          {
            x: current.x - previous.x,
            y: current.y - previous.y,
          },
          bounds(),
        ),
      )
      setDragging(true)
    }
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    pointers.current = withoutPointer(pointers.current, event.pointerId)

    if (pointers.current.length < 2) {
      pinch.current = null
    }

    if (pointers.current.length === 0) {
      setDragging(false)
    }
  }

  return {
    dragging,
    imageRef,
    reset,
    stageHandlers: {
      onDoubleClick,
      onPointerCancel: onPointerEnd,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onWheel,
    },
    view,
    zoomIn,
    zoomOut,
  }
}

type LightboxShellProps = {
  open: boolean
  label: string
  mode: LightboxMode
  layout?: LightboxCompareLayout
  caption?: string
  counter?: ReactNode
  stage: ReactNode
  zoom: ReturnType<typeof useLightboxView>
  onClose: () => void
  onNavigate?: (direction: number) => void
}

/** The dialog every mode shares: backdrop, toolbar, stage and caption. */
function LightboxShell({
  caption,
  counter,
  label,
  layout,
  mode,
  onClose,
  onNavigate,
  open,
  stage,
  zoom,
}: LightboxShellProps) {
  const labels = useTuryMessages()
  const portalContainer = usePortalContainer()
  const closeRef = useRef<HTMLButtonElement>(null)
  const {
    backdrop,
    caption: captionClass,
    footer,
    popup,
    toolbar,
    toolbarGroup,
    zoomLevel,
  } = styles({
    layout,
    mode,
  })
  const atMinimum = zoom.view.zoom <= LIGHTBOX_ZOOM_MINIMUM
  const atMaximum = zoom.view.zoom >= LIGHTBOX_ZOOM_MAXIMUM

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const modified = event.altKey || event.ctrlKey || event.metaKey

    if (event.defaultPrevented || modified) {
      return
    }

    const fromSlider = isOnDivider(event.target)
    const keys: Record<string, (() => void) | undefined> = {
      '+': zoom.zoomIn,
      '-': zoom.zoomOut,
      '0': zoom.reset,
      '=': zoom.zoomIn,
      ArrowLeft: onNavigate && !fromSlider ? () => onNavigate(-1) : undefined,
      ArrowRight: onNavigate && !fromSlider ? () => onNavigate(1) : undefined,
    }
    const action = keys[event.key]

    if (action) {
      event.preventDefault()
      action()
    }
  }

  return (
    <Dialog.Root
      onOpenChange={(nextOpen: boolean) => {
        if (!nextOpen) {
          onClose()
        }
      }}
      open={open}
    >
      <Dialog.Portal container={portalContainer}>
        <Dialog.Backdrop
          className={backdrop()}
          data-testid="lightbox-backdrop"
          forceRender
        />
        <Dialog.Popup
          aria-label={label}
          className={popup()}
          {...axes(
            styles,
            mode === 'compare'
              ? {
                  layout,
                  mode,
                }
              : {
                  mode,
                },
          )}
          data-testid="lightbox-popup"
          initialFocus={closeRef}
          onKeyDown={onKeyDown}
        >
          <div className={toolbar()} data-testid="lightbox-toolbar">
            <div>{counter}</div>
            <div className={toolbarGroup()}>
              <Button
                ariaLabel={labels.lightbox.zoomOut}
                data-testid="lightbox-zoom-out"
                disabledReason={
                  atMinimum ? labels.lightbox.zoomMinimum : undefined
                }
                onClick={zoom.zoomOut}
                size="icon-sm"
                variant="ghost"
              >
                <ZoomOutIcon />
              </Button>
              <span
                aria-live="polite"
                className={zoomLevel()}
                data-testid="lightbox-zoom-level"
              >
                {Math.round(zoom.view.zoom * 100)}%
              </span>
              <Button
                ariaLabel={labels.lightbox.zoomIn}
                data-testid="lightbox-zoom-in"
                disabledReason={
                  atMaximum ? labels.lightbox.zoomMaximum : undefined
                }
                onClick={zoom.zoomIn}
                size="icon-sm"
                variant="ghost"
              >
                <ZoomInIcon />
              </Button>
              <Button
                ariaLabel={labels.lightbox.resetZoom}
                data-testid="lightbox-reset-zoom"
                disabledReason={
                  atMinimum ? labels.lightbox.zoomMinimum : undefined
                }
                onClick={zoom.reset}
                size="icon-sm"
                variant="ghost"
              >
                <RotateCcwIcon />
              </Button>
              <Dialog.Close
                data-testid="lightbox-close"
                ref={closeRef}
                render={
                  <Button
                    ariaLabel={labels.common.close}
                    size="icon-sm"
                    variant="ghost"
                  />
                }
              >
                <X />
              </Dialog.Close>
            </div>
          </div>
          {stage}
          {caption ? (
            <div className={footer()}>
              <Dialog.Description
                className={captionClass()}
                data-testid="lightbox-caption"
              >
                {caption}
              </Dialog.Description>
            </div>
          ) : null}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function LightboxCounter({ index, total }: { index: number; total: number }) {
  const labels = useTuryMessages()
  const { counter } = styles()

  return (
    <span className={counter()} data-testid="lightbox-counter" role="status">
      {labels.lightbox.counter(index + 1, total)}
    </span>
  )
}

function LightboxGallery({
  images,
  label,
  onOpenChange,
  openImageId,
}: LightboxGalleryProps) {
  const labels = useTuryMessages()
  const index = images.findIndex((image) => image.id === openImageId)
  const current: LightboxImage | undefined = images[index]
  const open = current !== undefined
  // The popup fades out after the caller sets null; the image it fades with
  // is the one last shown, not an empty stage.
  const [lastShown, setLastShown] = useState(current)

  if (current && current !== lastShown) {
    setLastShown(current)
  }

  const shown = current ?? lastShown
  const shownIndex = shown ? images.indexOf(shown) : -1
  const zoom = useLightboxView(shown?.id ?? '')
  const { frame, image, navigation, stage } = styles({
    mode: 'gallery',
  })
  const several = images.length > 1

  if (current && several) {
    for (const direction of [-1, 1]) {
      preload(images[wrapIndex(index, direction, images.length)].src, {
        as: 'image',
      })
    }
  }

  function navigate(direction: number) {
    if (!several) {
      return
    }

    onOpenChange(images[wrapIndex(index, direction, images.length)].id)
  }

  return (
    <LightboxShell
      caption={shown?.caption}
      counter={
        shown && several ? (
          <LightboxCounter index={shownIndex} total={images.length} />
        ) : null
      }
      label={label}
      mode="gallery"
      onClose={() => onOpenChange(null)}
      onNavigate={navigate}
      open={open}
      stage={
        <div
          className={stage()}
          data-dragging={zoom.dragging ? '' : undefined}
          data-testid="lightbox-stage"
          data-zoomed={zoom.view.zoom > LIGHTBOX_ZOOM_MINIMUM ? '' : undefined}
          {...zoom.stageHandlers}
        >
          {shown ? (
            <div className={frame()} data-lightbox-frame="">
              <img
                alt={shown.alt}
                className={image()}
                data-dragging={zoom.dragging ? '' : undefined}
                data-testid="lightbox-image"
                decoding="async"
                draggable={false}
                ref={zoom.imageRef}
                src={shown.src}
                style={{
                  transform: transformOf(zoom.view),
                }}
              />
            </div>
          ) : null}
          {several ? (
            <>
              <div className={navigation()} data-side="start">
                <Button
                  ariaLabel={labels.lightbox.previous}
                  data-testid="lightbox-previous"
                  onClick={() => navigate(-1)}
                  shape="pill"
                  size="icon-lg"
                  variant="secondary"
                >
                  <ChevronLeft />
                </Button>
              </div>
              <div className={navigation()} data-side="end">
                <Button
                  ariaLabel={labels.lightbox.next}
                  data-testid="lightbox-next"
                  onClick={() => navigate(1)}
                  shape="pill"
                  size="icon-lg"
                  variant="secondary"
                >
                  <ChevronRight />
                </Button>
              </div>
            </>
          ) : null}
        </div>
      }
      zoom={zoom}
    />
  )
}

type LightboxComparedImageProps = {
  image: LightboxImage
  view: LightboxView
  dragging: boolean
  imageRef?: RefObject<HTMLImageElement | null>
  layout: LightboxCompareLayout
  testId: string
}

function LightboxLayerImage({
  dragging,
  image,
  imageRef,
  layout,
  testId,
  view,
}: LightboxComparedImageProps) {
  const { layerImage } = styles({
    layout,
    mode: 'compare',
  })

  return (
    <img
      alt={image.alt}
      className={layerImage()}
      data-dragging={dragging ? '' : undefined}
      data-testid={testId}
      decoding="async"
      draggable={false}
      ref={imageRef}
      src={image.src}
      style={{
        transform: transformOf(view),
      }}
    />
  )
}

function LightboxCompare({
  afterImageId,
  beforeImageId,
  images,
  label,
  layout = 'slider',
  onOpenChange,
  open,
}: LightboxCompareProps) {
  const labels = useTuryMessages()
  const [position, setPosition] = useState(50)
  const before = images.find((image) => image.id === beforeImageId)
  const after = images.find((image) => image.id === afterImageId)
  const zoom = useLightboxView(`${beforeImageId}:${afterImageId}`)
  const {
    badge,
    divider,
    dividerControl,
    dividerHandle,
    dividerThumb,
    frame,
    layer,
    stage,
  } = styles({
    layout,
    mode: 'compare',
  })

  const ready = before !== undefined && after !== undefined
  const stageAttributes = {
    'data-dragging': zoom.dragging ? '' : undefined,
    'data-testid': 'lightbox-stage',
    'data-zoomed': zoom.view.zoom > LIGHTBOX_ZOOM_MINIMUM ? '' : undefined,
  }

  function renderStage() {
    if (!ready) {
      return null
    }

    if (layout === 'side-by-side') {
      return (
        <div className={stage()} {...stageAttributes} {...zoom.stageHandlers}>
          {[
            {
              badgeText: labels.lightbox.before,
              image: before,
              testId: 'lightbox-before',
            },
            {
              badgeText: labels.lightbox.after,
              image: after,
              testId: 'lightbox-after',
            },
          ].map((side, index) => (
            <div className={frame()} data-lightbox-frame="" key={side.testId}>
              <span className={badge()}>{side.badgeText}</span>
              <LightboxLayerImage
                dragging={zoom.dragging}
                image={side.image}
                imageRef={index === 0 ? zoom.imageRef : undefined}
                layout={layout}
                testId={side.testId}
                view={zoom.view}
              />
            </div>
          ))}
        </div>
      )
    }

    return (
      <div className={stage()} {...stageAttributes} {...zoom.stageHandlers}>
        <div className={frame()} data-lightbox-frame="">
          <div className={layer()}>
            <LightboxLayerImage
              dragging={zoom.dragging}
              image={after}
              imageRef={zoom.imageRef}
              layout={layout}
              testId="lightbox-after"
              view={zoom.view}
            />
          </div>
          <div
            className={layer()}
            data-testid="lightbox-before-layer"
            style={{
              clipPath: `inset(0 ${100 - position}% 0 0)`,
            }}
          >
            <LightboxLayerImage
              dragging={zoom.dragging}
              image={before}
              layout={layout}
              testId="lightbox-before"
              view={zoom.view}
            />
          </div>
          <SliderPrimitive.Root
            className={divider()}
            data-testid="lightbox-divider"
            max={100}
            min={0}
            onValueChange={(value) => setPosition(value as number)}
            role="presentation"
            step={1}
            value={position}
          >
            <SliderPrimitive.Control className={dividerControl()}>
              <SliderPrimitive.Thumb
                className={dividerThumb()}
                data-lightbox-divider-thumb=""
                data-testid="lightbox-divider-thumb"
                getAriaLabel={() => labels.lightbox.divider}
                getAriaValueText={(_formatted, value) =>
                  labels.lightbox.dividerValue(value)
                }
              >
                <span aria-hidden="true" className={dividerHandle()}>
                  <ChevronLeft />
                  <ChevronRight />
                </span>
                <span aria-hidden="true" className={badge()} data-side="start">
                  {labels.lightbox.before}
                </span>
                <span aria-hidden="true" className={badge()} data-side="end">
                  {labels.lightbox.after}
                </span>
              </SliderPrimitive.Thumb>
            </SliderPrimitive.Control>
          </SliderPrimitive.Root>
        </div>
      </div>
    )
  }

  return (
    <LightboxShell
      label={label}
      layout={layout}
      mode="compare"
      onClose={() => onOpenChange(false)}
      open={open && ready}
      stage={renderStage()}
      zoom={zoom}
    />
  )
}

function Lightbox(properties: LightboxProps) {
  if (properties.mode === 'compare') {
    return <LightboxCompare {...properties} />
  }

  return <LightboxGallery {...properties} />
}

export { Lightbox }
