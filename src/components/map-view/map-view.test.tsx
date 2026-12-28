import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MapView } from './map-view'
import type { MapViewProps } from './map-view.types'

type MarkerProps = {
  children: ReactNode
  draggable?: boolean
  onDragEnd?: (event: unknown) => void
  position: {
    lat: number
    lng: number
  }
}

type MapProps = {
  children: ReactNode
  colorScheme?: string
  mapId?: string
  onClick?: (event: unknown) => void
}

// The Maps JavaScript API cannot load in jsdom: a stand-in of the library that
// records what the component asks of it.
const google = vi.hoisted(() => ({
  camera: {
    fitBounds: vi.fn(),
    panTo: vi.fn(),
    setCenter: vi.fn(),
    setZoom: vi.fn(),
  },
  loads: 'load' as 'error' | 'load',
  map: null as MapProps | null,
  markers: [] as MarkerProps[],
}))

vi.mock('@vis.gl/react-google-maps', async () => {
  const { useEffect } = await import('react')

  return {
    AdvancedMarker: (props: MarkerProps) => {
      google.markers.push(props)

      return (
        <div
          data-lat={props.position.lat}
          data-lng={props.position.lng}
          data-testid="advanced-marker"
        >
          {props.children}
        </div>
      )
    },
    APIProvider: ({
      children,
      onError,
      onLoad,
    }: {
      children: ReactNode
      onError?: (error: unknown) => void
      onLoad?: () => void
    }) => {
      useEffect(() => {
        if (google.loads === 'load') {
          onLoad?.()
        } else {
          onError?.(new Error('bad key'))
        }
      }, [onError, onLoad])

      return <>{children}</>
    },
    Map: (props: MapProps) => {
      google.map = props

      return <div data-testid="google-map">{props.children}</div>
    },
    useMap: () => google.camera,
  }
})

type Spot = {
  id: string
  name: string
  position: {
    latitude: number
    longitude: number
  }
}

const SPOTS: Spot[] = [
  {
    id: 'north-beach',
    name: 'North Beach',
    position: {
      latitude: -2.483,
      longitude: -44.254,
    },
  },
  {
    id: 'lagoon',
    name: 'Lagoon',
    position: {
      latitude: -2.462,
      longitude: -44.196,
    },
  },
]

function renderMap(props: Partial<MapViewProps<Spot>> = {}) {
  return render(
    <MapView
      apiKey="browser-key"
      itemKey="id"
      itemLabel="name"
      itemPosition="position"
      items={SPOTS}
      label="Bike spots"
      {...props}
    />,
  )
}

function mapClick(target: Element, latLng = { lat: -2.49, lng: -44.26 }) {
  act(() => {
    google.map?.onClick?.({
      detail: {
        latLng,
      },
      domEvent: {
        target,
      },
    })
  })
}

afterEach(() => {
  google.loads = 'load'
  google.map = null
  google.markers = []
  vi.clearAllMocks()
  delete document.documentElement.dataset.colorScheme
})

describe('MapView', () => {
  it('is a region named by its label, with one button per place, on the demo map id by default', () => {
    renderMap()

    expect(
      screen.getByRole('region', {
        name: 'Bike spots',
      }),
    ).toBeTruthy()
    expect(
      screen.getByRole('button', {
        name: 'North Beach',
      }),
    ).toBeTruthy()
    expect(screen.getAllByTestId('advanced-marker')).toHaveLength(2)
    expect(google.map?.mapId).toBe('DEMO_MAP_ID')
  })

  it('anchors each marker at its item’s position', () => {
    renderMap()

    const [first] = screen.getAllByTestId('advanced-marker')

    expect(first?.dataset.lat).toBe('-2.483')
    expect(first?.dataset.lng).toBe('-44.254')
  })

  it('says so in place when the Maps API fails to load', () => {
    google.loads = 'error'
    renderMap()

    expect(screen.getByRole('alert').textContent).toContain(
      'The map could not be loaded',
    )
  })

  it('fits every marker on the first view without a centre, and goes to the centre when given', () => {
    const view = renderMap()

    expect(google.camera.fitBounds).toHaveBeenCalledWith(
      {
        east: -44.196,
        north: -2.462,
        south: -2.483,
        west: -44.254,
      },
      48,
    )

    view.rerender(
      <MapView
        apiKey="browser-key"
        center={{
          latitude: -2.47,
          longitude: -44.2,
        }}
        itemKey="id"
        itemLabel="name"
        itemPosition="position"
        items={SPOTS}
        label="Bike spots"
        zoom={15}
      />,
    )

    expect(google.camera.panTo).toHaveBeenCalledWith({
      lat: -2.47,
      lng: -44.2,
    })
    expect(google.camera.setZoom).toHaveBeenCalledWith(15)
  })

  it('selects a marker on click and delivers its key; a second click clears it', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    renderMap({
      onSelect,
    })

    const marker = screen.getByRole('button', {
      name: 'North Beach',
    })

    await user.click(marker)

    expect(onSelect).toHaveBeenLastCalledWith('north-beach')
    expect(marker.getAttribute('aria-pressed')).toBe('true')

    await user.click(marker)

    expect(onSelect).toHaveBeenLastCalledWith(null)
  })

  it('clears the selection on a click on the empty map, not on a click on a marker', () => {
    const onSelect = vi.fn()

    renderMap({
      defaultSelected: 'north-beach',
      onSelect,
    })

    mapClick(
      screen.getByRole('button', {
        name: 'North Beach',
      }),
    )

    expect(onSelect).not.toHaveBeenCalled()

    mapClick(screen.getByTestId('google-map'))

    expect(onSelect).toHaveBeenCalledWith(null)
  })

  it('follows the page’s scheme', () => {
    document.documentElement.dataset.colorScheme = 'dark'
    renderMap()

    expect(google.map?.colorScheme).toBe('DARK')
  })

  describe('pin mode', () => {
    const PIN = {
      latitude: -2.483,
      longitude: -44.254,
    }

    function pinButton() {
      return screen.getByRole('button', {
        name: 'Marked point. Drag it, or use the arrow keys to move it',
      })
    }

    it('draws a draggable pin where it is told, and reports where a drag left it', () => {
      const onPinChange = vi.fn()

      renderMap({
        onPinChange,
        pin: PIN,
      })

      const marker = google.markers.find((each) => each.draggable)

      expect(pinButton()).toBeTruthy()
      expect(marker?.position).toEqual({
        lat: PIN.latitude,
        lng: PIN.longitude,
      })

      act(() => {
        marker?.onDragEnd?.({
          latLng: {
            lat: () => -2.5,
            lng: () => -44.3,
          },
        })
      })

      expect(onPinChange).toHaveBeenCalledWith({
        latitude: -2.5,
        longitude: -44.3,
      })
    })

    it('marks the point a click on the empty map names, and keeps the selection', () => {
      const onPinChange = vi.fn()
      const onSelect = vi.fn()

      renderMap({
        defaultSelected: 'north-beach',
        onPinChange,
        onSelect,
        pin: null,
      })

      mapClick(screen.getByTestId('google-map'))

      expect(onPinChange).toHaveBeenCalledWith({
        latitude: -2.49,
        longitude: -44.26,
      })
      expect(onSelect).not.toHaveBeenCalled()
    })

    it('moves the focused pin with the arrow keys, further with Shift', async () => {
      const user = userEvent.setup()
      const onPinChange = vi.fn()

      renderMap({
        onPinChange,
        pin: PIN,
      })

      pinButton().focus()
      await user.keyboard('{ArrowUp}')

      expect(onPinChange).toHaveBeenLastCalledWith({
        latitude: PIN.latitude + 0.0002,
        longitude: PIN.longitude,
      })

      await user.keyboard('{Shift>}{ArrowLeft}{/Shift}')

      expect(onPinChange).toHaveBeenLastCalledWith({
        latitude: PIN.latitude,
        longitude: PIN.longitude - 0.002,
      })
    })

    it('shows no pin without pin mode', () => {
      renderMap({
        pin: PIN,
      })

      expect(
        screen.queryByRole('button', {
          name: /Marked point/u,
        }),
      ).toBeNull()
    })
  })
})

describe('MapView details', () => {
  it('centres on the only place instead of fitting a box with no size', () => {
    renderMap({
      items: SPOTS.slice(0, 1),
    })

    expect(google.camera.fitBounds).not.toHaveBeenCalled()
    expect(google.camera.setCenter).toHaveBeenCalledWith({
      lat: -2.483,
      lng: -44.254,
    })
    expect(google.camera.setZoom).toHaveBeenCalledOnce()
  })

  it('leaves the camera alone with no place to show', () => {
    renderMap({
      items: [],
    })

    expect(google.camera.fitBounds).not.toHaveBeenCalled()
    expect(google.camera.setCenter).not.toHaveBeenCalled()
  })

  it('holds the selection the page owns, still reports, and pans to a new one', async () => {
    const onSelect = vi.fn()
    const view = renderMap({
      onSelect,
      selected: null,
    })

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Lagoon',
      }),
    )

    expect(onSelect).toHaveBeenCalledWith('lagoon')
    expect(
      screen
        .getByRole('button', {
          name: 'Lagoon',
        })
        .getAttribute('aria-pressed'),
    ).toBe('false')

    view.rerender(
      <MapView
        apiKey="browser-key"
        itemKey="id"
        itemLabel="name"
        itemPosition="position"
        items={SPOTS}
        label="Bike spots"
        onSelect={onSelect}
        selected="lagoon"
      />,
    )

    expect(google.camera.panTo).toHaveBeenLastCalledWith({
      lat: -2.462,
      lng: -44.196,
    })
  })

  it('reads a place through functions, with its own mark and tone', () => {
    renderMap({
      itemKey: (spot) => spot.id,
      itemLabel: (spot) => spot.name.toUpperCase(),
      itemLeftSection: (spot) => (spot.id === 'lagoon' ? <b>12</b> : null),
      itemPosition: (spot) => spot.position,
      itemTone: (spot) => (spot.id === 'lagoon' ? 'success' : 'default'),
    })

    const lagoon = screen.getByText('LAGOON').closest('button')
    const beach = screen.getByText('NORTH BEACH').closest('button')

    expect(lagoon?.textContent).toBe('12LAGOON')
    expect(lagoon?.dataset.tone).toBe('success')
    expect(beach?.dataset.tone).toBe('default')
  })

  it('turns dark with the page while it is open', async () => {
    renderMap()

    expect(google.map?.colorScheme).toBe('LIGHT')

    document.documentElement.classList.add('dark')

    try {
      await waitFor(() => expect(google.map?.colorScheme).toBe('DARK'))
    } finally {
      document.documentElement.classList.remove('dark')
    }
  })

  it('marks nothing for a click or a drag that names no point', async () => {
    const onPinChange = vi.fn()

    renderMap({
      onPinChange,
      pin: {
        latitude: 1,
        longitude: 2,
      },
    })
    act(() => {
      google.map?.onClick?.({
        detail: {
          latLng: null,
        },
      })
      google.markers
        .find((each) => each.draggable)
        ?.onDragEnd?.({
          latLng: null,
        })
    })
    screen
      .getByRole('button', {
        name: /^Marked point/u,
      })
      .focus()
    await userEvent.keyboard('a')

    expect(onPinChange).not.toHaveBeenCalled()
  })
})
