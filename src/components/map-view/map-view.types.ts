/**
 * MapView
 *
 * An interactive Google map of places — bike spots, stores, pickup points —
 * each one a marker the reader can pick, by pointer or by keyboard, and,
 * when asked, a pin the reader moves to mark a point.
 *
 * Behavior:
 * - Data comes in as the app's own objects with extractors, the contract Tree
 *   and Board take: `itemKey`, `itemLabel` and `itemPosition` read each item,
 *   `itemTone` and `itemLeftSection` dress its marker
 * - Every marker is a real button named by its label, in the tab order, with
 *   its selection exposed as `aria-pressed`. Enter or Space picks it; a click
 *   on the empty map clears the selection, `onSelect(null)`
 * - `selected` / `defaultSelected` / `onSelect` is the controlled/uncontrolled
 *   pair Tree uses. A selection that comes from outside — a row picked in a
 *   list beside the map — pans the map to its marker
 * - Without `center`, the first view fits every marker; with it, `zoom`
 *   (default 10) applies. Later changes to either move the map
 * - Pin mode (`onPinChange`): a click on the empty map puts the pin there
 *   instead of clearing the selection, the pin drags, and focused it moves
 *   with the arrow keys (Shift for bigger steps); every move reports the new
 *   point. `pin` is controlled: the map draws what it is handed
 * - The map follows the page's scheme, the one ColorSchemeProvider writes on
 *   the root (`data-color-scheme`): Google's light or dark map
 * - Until the Maps JavaScript API has loaded the map shows a spinner; if it
 *   fails (a bad key, no network), it says so in place (`mapView.error`),
 *   never a blank box
 * - `label` is required and names the map's region
 * - `height` is a token: sm (16rem), md (24rem, default), lg (32rem), or fill
 *   for a parent that sets the height
 *
 * Keys and terms:
 * - `apiKey` is the browser key of Google Maps Platform: public by nature,
 *   so it must be restricted to the app's domains and to the Maps JavaScript
 *   API. `mapId` names a cloud map style; Google's demo one is the default
 * - Google's terms ask that Places results shown on a map are shown on a
 *   Google map: this component is that map
 *
 * Implementation:
 * - @vis.gl/react-google-maps (APIProvider, Map, AdvancedMarker); markers are
 *   AdvancedMarkers whose content is React, so the button, its section and
 *   its state are ordinary React
 * - <MapView apiKey={key} itemKey="id" itemLabel="name" itemPosition="position" items={spots} label="Bike spots" />
 *
 * Dependencies: @vis.gl/react-google-maps
 */

export type MapViewHeight = 'sm' | 'md' | 'lg' | 'fill'

export type MapViewTone = 'default' | 'info' | 'success' | 'warning' | 'danger'

export type MapViewCoordinates = {
  latitude: number // degrees north, -90 to 90
  longitude: number // degrees east, -180 to 180
}

export type MapViewItemKey<T> = keyof T | ((item: T) => string)

export type MapViewItemLabel<T> = keyof T | ((item: T) => string)

export type MapViewItemPosition<T> = keyof T | ((item: T) => MapViewCoordinates)

export type MapViewProps<T> = {
  apiKey: string // the browser key of Google Maps Platform (required)
  mapId?: string // a cloud map style; default Google's demo map id
  label: string // names the map's region for assistive technology (required)
  items: T[] // the places to mark (required)
  itemKey: MapViewItemKey<T> // stable identity; what `onSelect` reports (required)
  itemLabel: MapViewItemLabel<T> // the marker's text and accessible name (required)
  itemPosition: MapViewItemPosition<T> // where the marker sits (required)
  itemTone?: (item: T) => MapViewTone // the marker's dot colour; default 'default'
  itemLeftSection?: (item: T) => React.ReactNode // replaces the dot, e.g. an icon
  center?: MapViewCoordinates // first view's centre; default fits every marker
  zoom?: number // zoom level with `center`, 0 to 22; default 10
  selected?: string | null // controlled selected key
  defaultSelected?: string | null // uncontrolled selected key
  onSelect?: (key: string | null) => void // a marker's key, or null on the empty map
  height?: MapViewHeight // token height; default md
  pin?: MapViewCoordinates | null // a point the reader marks, drawn as a draggable pin; null shows none
  onPinChange?: (point: MapViewCoordinates) => void // turns pin mode on: a click on the empty map, a drag or the arrow keys move the pin
}
