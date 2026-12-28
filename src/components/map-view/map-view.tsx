import { Button as ButtonPrimitive } from '@base-ui/react/button'
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  type MapMouseEvent,
  useMap,
} from '@vis.gl/react-google-maps'
import { useEffect, useRef, useState } from 'react'
import { tv } from 'tailwind-variants'
import { Loader } from '@/components/loader'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { AlertCircle } from '@/internal/icons'
import { axes } from '@/support/utils'

import type {
  MapViewCoordinates,
  MapViewItemKey,
  MapViewItemLabel,
  MapViewItemPosition,
  MapViewProps,
  MapViewTone,
} from './map-view.types'

const DEFAULT_MAP_ID = 'DEMO_MAP_ID'
const DEFAULT_ZOOM = 10
const FIT_MAX_ZOOM = 14
const FIT_PADDING = 48
const MARKER_SELECTOR = '.map-view-marker, .map-view-pin'
// How far an arrow key moves the pin, in degrees: about 20 m, and 200 m with Shift.
const PIN_STEP = 0.0002
const PIN_STEP_LARGE = 0.002

const styles = tv({
  defaultVariants: {
    height: 'md',
  },
  slots: {
    canvas: 'map-view-canvas size-full [&_.gm-style]:font-sans',
    errorIcon: 'map-view-error-icon size-6 text-destructive',
    overlay: [
      'map-view-overlay absolute inset-0 z-10 flex flex-col items-center justify-center gap-2',
      'bg-muted p-4 text-center text-muted-foreground text-sm',
    ],
    root: 'map-view-root relative isolate w-full overflow-hidden rounded-lg border bg-muted text-foreground',
  },
  variants: {
    height: {
      fill: {
        root: 'h-full min-h-64',
      },
      lg: {
        root: 'h-[32rem]',
      },
      md: {
        root: 'h-96',
      },
      sm: {
        root: 'h-64',
      },
    },
  },
})

const markerStyles = tv({
  defaultVariants: {
    selected: false,
    tone: 'default',
  },
  slots: {
    anchor: 'map-view-anchor has-focus-visible:z-20 has-[[data-selected]]:z-10',
    markerDot: 'map-view-marker-dot size-2.5 shrink-0 rounded-full',
    markerLabel: 'map-view-marker-label max-w-40 truncate',
    marker: [
      'map-view-marker relative flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border',
      'py-1 pr-2.5 pl-1.5 font-medium text-xs shadow-md outline-none transition-colors',
      'focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none',
    ],
    markerSection:
      'map-view-marker-section flex shrink-0 items-center [&_svg]:size-3.5',
    markerTail:
      'map-view-marker-tail absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border-r border-b',
  },
  variants: {
    selected: {
      false: {
        marker: 'border-border bg-background text-foreground hover:bg-accent',
        markerTail: 'border-border bg-background',
      },
      true: {
        markerDot: 'ring-2 ring-primary-foreground',
        marker: 'border-primary bg-primary text-primary-foreground',
        markerTail: 'border-primary bg-primary',
      },
    },
    tone: {
      danger: {
        markerDot: 'bg-destructive',
      },
      default: {
        markerDot: 'bg-foreground',
      },
      info: {
        markerDot: 'bg-info',
      },
      success: {
        markerDot: 'bg-success',
      },
      warning: {
        markerDot: 'bg-warning',
      },
    },
  },
})

const pinStyles = tv({
  slots: {
    head: [
      'map-view-pin-head size-6 rounded-full border-[3px] border-background bg-primary shadow-lg',
      'transition-transform group-active:scale-110 motion-reduce:transition-none',
    ],
    pin: [
      'map-view-pin group flex cursor-grab flex-col items-center outline-none active:cursor-grabbing',
      'focus-visible:[&>.map-view-pin-head]:ring-3 focus-visible:[&>.map-view-pin-head]:ring-ring/50',
    ],
    stem: 'map-view-pin-stem -mt-0.5 h-3 w-0.5 rounded-full bg-primary shadow',
  },
})

function read<T, R>(item: T, accessor: keyof T | ((item: T) => R)): R {
  return typeof accessor === 'function'
    ? (accessor as (item: T) => R)(item)
    : (item[accessor] as R)
}

function keyOf<T>(item: T, accessor: MapViewItemKey<T>) {
  return String(read<T, string>(item, accessor))
}

function labelOf<T>(item: T, accessor: MapViewItemLabel<T>) {
  return String(read<T, string>(item, accessor))
}

function positionOf<T>(item: T, accessor: MapViewItemPosition<T>) {
  return read<T, MapViewCoordinates>(item, accessor)
}

type MapViewMarkerButtonProps = {
  label: string
  leftSection?: React.ReactNode
  onPress: () => void
  selected: boolean
  tone: MapViewTone
}

function MapViewMarkerButton({
  label,
  leftSection,
  onPress,
  selected,
  tone,
}: MapViewMarkerButtonProps) {
  const { marker, markerDot, markerLabel, markerSection, markerTail } =
    markerStyles({
      selected,
      tone,
    })
  const hasSection =
    leftSection !== undefined && leftSection !== null && leftSection !== false

  return (
    <ButtonPrimitive
      aria-pressed={selected}
      className={marker()}
      data-selected={selected ? '' : undefined}
      {...axes(markerStyles, {
        tone,
      })}
      onClick={onPress}
    >
      {hasSection ? (
        <span aria-hidden="true" className={markerSection()}>
          {leftSection}
        </span>
      ) : (
        <span aria-hidden="true" className={markerDot()} />
      )}
      <span className={markerLabel()}>{label}</span>
      <span aria-hidden="true" className={markerTail()} />
    </ButtonPrimitive>
  )
}

type MapViewPinProps = {
  label: string
  onMove: (point: MapViewCoordinates) => void
  position: MapViewCoordinates
}

const PIN_MOVES: Record<string, [number, number]> = {
  ArrowDown: [-1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [1, 0],
}

/** The marked point: a button that drags, and moves with the arrow keys. */
function MapViewPin({ label, onMove, position }: MapViewPinProps) {
  const { head, pin, stem } = pinStyles()

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const move = PIN_MOVES[event.key]

    if (!move) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    const step = event.shiftKey ? PIN_STEP_LARGE : PIN_STEP

    onMove({
      latitude: position.latitude + move[0] * step,
      longitude: position.longitude + move[1] * step,
    })
  }

  return (
    <ButtonPrimitive
      aria-label={label}
      className={pin()}
      onKeyDown={handleKeyDown}
    >
      <span aria-hidden="true" className={head()} />
      <span aria-hidden="true" className={stem()} />
    </ButtonPrimitive>
  )
}

type DocumentScheme = 'dark' | 'light'

function documentScheme(): DocumentScheme {
  if (typeof document === 'undefined') {
    return 'light'
  }

  const root = document.documentElement
  const dark =
    root.dataset.colorScheme === 'dark' || root.classList.contains('dark')

  return dark ? 'dark' : 'light'
}

/** The page's scheme as the provider wrote it on the root, kept in step. */
function useDocumentScheme(watch: boolean): DocumentScheme {
  const [scheme, setScheme] = useState(documentScheme)

  useEffect(() => {
    if (!watch || typeof MutationObserver === 'undefined') {
      return
    }

    const observer = new MutationObserver(() => setScheme(documentScheme()))

    observer.observe(document.documentElement, {
      attributeFilter: ['class', 'data-color-scheme'],
      attributes: true,
    })

    return () => observer.disconnect()
  }, [watch])

  return scheme
}

type MapViewStatus = 'loading' | 'ready' | 'error'

type MapViewEntry<T> = {
  item: T
  key: string
  label: string
  position: MapViewCoordinates
}

type MapViewLatLng = {
  lat: number
  lng: number
}

// What a dragged marker reports: the point where it was let go.
type MapViewDragEnd = {
  latLng: {
    lat: () => number
    lng: () => number
  } | null
}

function latLngOf(position: MapViewCoordinates): MapViewLatLng {
  return {
    lat: position.latitude,
    lng: position.longitude,
  }
}

function boundsOf(positions: MapViewCoordinates[]) {
  const longitudes = positions.map((position) => position.longitude)
  const latitudes = positions.map((position) => position.latitude)

  return {
    east: Math.max(...longitudes),
    north: Math.max(...latitudes),
    south: Math.min(...latitudes),
    west: Math.min(...longitudes),
  }
}

type MapViewCameraProps = {
  center: MapViewCoordinates | undefined
  positions: MapViewCoordinates[]
  selected: MapViewCoordinates | undefined
  zoom: number | undefined
}

/**
 * Moves the camera the props ask for: the given centre and zoom; else, once,
 * every marker in view as soon as there are markers; and a selection from
 * outside, panned to.
 */
function MapViewCamera({
  center,
  positions,
  selected,
  zoom,
}: MapViewCameraProps) {
  const map = useMap()
  const fitted = useRef(false)
  const viewKey = JSON.stringify([center, zoom])
  const selectedKey = JSON.stringify(selected ?? null)

  useEffect(() => {
    if (!map || !center) {
      return
    }

    map.panTo(latLngOf(center))
    map.setZoom(zoom ?? DEFAULT_ZOOM)
  }, [map, viewKey])

  useEffect(() => {
    if (!map || center || fitted.current || positions.length === 0) {
      return
    }

    fitted.current = true

    if (positions.length === 1) {
      map.setCenter(latLngOf(positions[0] as MapViewCoordinates))
      map.setZoom(FIT_MAX_ZOOM)

      return
    }

    map.fitBounds(boundsOf(positions), FIT_PADDING)
  }, [map, center, positions])

  useEffect(() => {
    if (map && selected && !center) {
      map.panTo(latLngOf(selected))
    }
  }, [map, selectedKey])

  return null
}

function MapView<T>({
  apiKey,
  center,
  defaultSelected = null,
  height,
  itemKey,
  itemLabel,
  itemLeftSection,
  itemPosition,
  itemTone,
  items,
  label,
  mapId = DEFAULT_MAP_ID,
  onPinChange,
  onSelect,
  pin,
  selected,
  zoom,
}: MapViewProps<T>) {
  const labels = useTuryMessages()
  const scheme = useDocumentScheme(true)
  const [status, setStatus] = useState<MapViewStatus>('loading')
  const [innerSelected, setInnerSelected] = useState<string | null>(
    defaultSelected,
  )
  const current = selected === undefined ? innerSelected : selected

  const entries: MapViewEntry<T>[] = items.map((item) => ({
    item,
    key: keyOf(item, itemKey),
    label: labelOf(item, itemLabel),
    position: positionOf(item, itemPosition),
  }))

  const select = (key: string | null) => {
    if (selected === undefined) {
      setInnerSelected(key)
    }
    onSelect?.(key)
  }

  function handleLoad() {
    setStatus('ready')
  }

  function handleError() {
    setStatus('error')
  }

  // A click on a marker is the marker's; on the empty map it marks the point in pin mode, else clears the selection.
  function handleMapClick(event: MapMouseEvent) {
    const target = event.domEvent?.target
    const onMarker =
      target instanceof Element ? target.closest(MARKER_SELECTOR) : null

    if (onMarker) {
      return
    }

    const point = event.detail.latLng

    if (onPinChange) {
      if (point) {
        onPinChange({
          latitude: point.lat,
          longitude: point.lng,
        })
      }

      return
    }

    select(null)
  }

  function handlePinDragEnd(event: MapViewDragEnd) {
    const point = event.latLng

    if (point && onPinChange) {
      onPinChange({
        latitude: point.lat(),
        longitude: point.lng(),
      })
    }
  }

  const selectedEntry = entries.find((entry) => entry.key === current)
  const { canvas, errorIcon, overlay, root } = styles({
    height,
  })

  return (
    <section
      aria-busy={status === 'loading'}
      aria-label={label}
      className={root()}
      data-status={status}
      {...axes(styles, {
        height,
      })}
    >
      <div className={canvas()}>
        <APIProvider apiKey={apiKey} onError={handleError} onLoad={handleLoad}>
          <GoogleMap
            clickableIcons={false}
            colorScheme={scheme === 'dark' ? 'DARK' : 'LIGHT'}
            defaultCenter={latLngOf(center ?? { latitude: 0, longitude: 0 })}
            defaultZoom={center ? (zoom ?? DEFAULT_ZOOM) : 1}
            disableDefaultUI
            gestureHandling="greedy"
            mapId={mapId}
            onClick={handleMapClick}
            zoomControl
          >
            <MapViewCamera
              center={center}
              positions={entries.map((entry) => entry.position)}
              selected={selectedEntry?.position}
              zoom={zoom}
            />
            {entries.map((entry) => (
              <AdvancedMarker
                key={entry.key}
                position={latLngOf(entry.position)}
                zIndex={entry.key === current ? 2 : 1}
              >
                <MapViewMarkerButton
                  label={entry.label}
                  leftSection={itemLeftSection?.(entry.item)}
                  onPress={() =>
                    select(entry.key === current ? null : entry.key)
                  }
                  selected={entry.key === current}
                  tone={itemTone?.(entry.item) ?? 'default'}
                />
              </AdvancedMarker>
            ))}
            {pin && onPinChange ? (
              <AdvancedMarker
                draggable
                onDragEnd={handlePinDragEnd}
                position={latLngOf(pin)}
                zIndex={3}
              >
                <MapViewPin
                  label={labels.mapView.pin}
                  onMove={onPinChange}
                  position={pin}
                />
              </AdvancedMarker>
            ) : null}
          </GoogleMap>
        </APIProvider>
      </div>
      {status === 'loading' ? (
        <div className={overlay()}>
          <Loader label={labels.mapView.loading} />
        </div>
      ) : null}
      {status === 'error' ? (
        <div className={overlay()} role="alert">
          <AlertCircle aria-hidden="true" className={errorIcon()} />
          <span>{labels.mapView.error}</span>
        </div>
      ) : null}
    </section>
  )
}

export { MapView }
