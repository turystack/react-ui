/**
 * Select
 *
 * Dropdown selection component supporting single and multiple modes,
 * searchable filtering, option grouping, and infinite scroll.
 *
 * Behavior:
 * - Single mode: click opens popover, selecting an item shows checkmark and closes
 * - Multiple mode: click opens popover, items have checkboxes, selected shown as badges (max 2 visible + "+N")
 * - Searchable: renders a filter input inside the popover (ignoring case and accents)
 * - Debounce mode delays onSearchChange calls (useful for remote search)
 * - Option grouping: groups options under section headers
 * - Creatable: `creatable` offers the query as a new option when nothing matches
 *   it, and implies `searchable`. It replaces the old Combobox — a field you
 *   type into that also keeps what did not match is a Select with one more row
 * - Infinite scroll: triggers onLoadMore when scrolling near bottom
 * - renderOption/renderValue allow custom rendering of items and selected display
 * - Empty state: shows emptySection when no options match; a plain text gets
 *   the icon and the centre of an EmptyState, a node is drawn as given
 * - `outcome` is the alternative to `options`: it carries the states of a
 *   remote read and the field paints them inside its own popup, because a
 *   select is a field and a form must survive its options failing to load;
 *   not_found (the record the options hang from does not exist) says so
 *   with no retry
 * - A failed read never disables the trigger: a disabled control fires no
 *   pointer events, so disabling it would put the reason out of reach
 * - disabledReason blocks the select like `disabled` and says why: the
 *   trigger stays in the tab order (aria-disabled, not the attribute), never
 *   opens, picks nothing by typing, hides the clear control, and a tooltip
 *   shows the reason on hover and on keyboard focus; the trigger is described
 *   by it (ARC-ERR-9). It wins over `disabled`; while `loading` it waits
 * - `width` sizes the trigger: `full` (default) fills its column, `auto` fits
 *   its content and never shrinks below the selected label inside a flex row,
 *   `sm`/`md`/`lg` are fixed presets (the same scale as SpotlightSearch)
 * - The popup is never narrower than the trigger and grows to its longest
 *   option, up to 32rem or the room on screen; `width` sizes the trigger only
 * - The trigger is named by `ariaLabel`, or by a `<label htmlFor>` pointing at
 *   its `id`; with neither it has no name beyond its value. Inside a
 *   Form.Field it takes the field's id, description/error ids and error state
 *   without being given an `id` (an explicit `id` wins)
 * - The clear control is a real <button> named by `labels.common.clear`,
 *   sitting beside the trigger rather than inside it (no interactive element
 *   nested in the trigger button); clearing hands focus back to the trigger.
 *   A `rightSection` takes its place
 * - Multiple mode: a badge's × removes that value on a pointer click; it is
 *   hidden from assistive tech and the tab order (the listbox is where the
 *   keyboard deselects), so the trigger holds nothing interactive
 *
 * Implementation:
 * - Non-searchable single mode renders the Base UI Select listbox
 * - Searchable single and multiple modes render a Base UI Popover holding a
 *   search input plus a roving-focus listbox (arrows move, Enter/Space picks)
 * - Generic types: T (option type), InputValue (value in), OutputValue (value out)
 * - optionLabel/optionValue can be key of T or extractor function
 * - Every trigger is role="combobox" with aria-expanded and aria-controls
 * - A `select-root` wrapper holds the trigger and its clear button and takes
 *   the trigger's width, so `width` behaves the same in a flex row
 * - <Select mode="single" options={items} optionLabel="name" optionValue="id" value={v} onChange={setV} />
 * - <Select mode="multiple" options={items} optionLabel="name" optionValue="id" searchable />
 * - <Flex><Select mode="single" width="auto" options={items} optionLabel="name" optionValue="id" /></Flex>
 * - <label htmlFor="interval">Interval</label><Select id="interval" mode="single" … />
 * - <Select ariaLabel="Billing interval" mode="single" options={intervals} … />
 * - <Select mode="single" creatable creatableOptions={{ onCreate: addTag }} options={tags} … />
 * - <Select disabledReason="You can't change your own role" mode="single" … />
 *
 * Dependencies: @base-ui/react (Select, Popover), Badge component, Loader component,
 * EmptyState component, Button component, @turystack/react-hooks (DataOutcome),
 * Form.Field context, TuryMessagesProvider (common.clear)
 */

import type { DataOutcome } from '@turystack/react-hooks'

export type SelectMode = 'single' | 'multiple'

export type SelectInfiniteProps = {
  loadingMoreText?: string // text shown while loading more
  hasMore?: boolean // whether more items can be loaded
  loadingMore?: boolean // loading state for infinite scroll
  error?: boolean // the next page failed; the options already loaded stay
  errorSection?: React.ReactNode // content shown at the end of the list when error is true
  onLoadMore?: () => void // fires when scroll hits bottom
}

/** Where the create row sits relative to the options that did match. */
export type SelectCreatablePosition = 'top' | 'bottom'

export type SelectCreatableOptions = {
  /** Offers the row even when an option already carries that label. */
  allowDuplicates?: boolean
  /** Wording of the create row; default `Create "<query>"`. */
  label?: (query: string) => string
  /** Shortest query that may be created; default 1. */
  minLength?: number
  /** Makes an option out of the query. May return a promise: the row spins
   * until it settles, and the search clears only once it resolves. */
  onCreate?: (query: string) => void | Promise<void>
  /** Where the row sits in the list; default top. */
  position?: SelectCreatablePosition
}

export type SelectSize = 'sm' | 'md' | 'lg'
export type SelectVariant = 'default' | 'ghost'
export type SelectWidth = 'auto' | 'full' | 'sm' | 'md' | 'lg'

export type SelectStaticProps<T> = {
  options: T[] // array of option objects
  outcome?: never
}

export type SelectOutcomeProps<T> = {
  options?: never
  outcome: DataOutcome<T[]> // the states of a remote read
}

export type SelectDataProps<T> = SelectStaticProps<T> | SelectOutcomeProps<T>

export type BaseSelectProps<T, OutputValue> = {
  optionLabel: keyof T | ((option: T) => string) // how to extract display label
  optionValue: keyof T | ((option: T) => OutputValue) // how to extract option value
  optionGroup?: keyof T | ((option: T) => string) // optional grouping key
  renderOption?: (option: T) => React.ReactNode // custom option renderer
  renderValue?: (option: T) => React.ReactNode // custom selected value renderer
  placeholder?: string // placeholder text when nothing selected
  searchable?: boolean // enables search/filter input
  creatable?: boolean // offers the query as a new option; implies searchable
  creatableOptions?: SelectCreatableOptions // wording, placement and the handler
  searchPlaceholder?: string // placeholder for search input
  searchValue?: string // controlled search input value
  deniedSection?: React.ReactNode // replaces the Unavailable card of a denied read
  emptySection?: React.ReactNode // content shown when no options match
  errorSection?: React.ReactNode // content shown when the outcome failed
  notFoundSection?: React.ReactNode // replaces the card of a not_found read
  leftSection?: React.ReactNode // element on the left of trigger
  rightSection?: React.ReactNode // element on the right of trigger
  onSearchChange?: (query: string) => void // fires when search input changes
  debounce?: boolean // debounces onSearchChange calls
  infinite?: SelectInfiniteProps // infinite scroll configuration
  disabled?: boolean // prevents interaction
  disabledReason?: string // blocks it, stays focusable, tooltip says why
  loading?: boolean // shows loading state
  size?: SelectSize // visual size
  variant?: SelectVariant // visual style variant
  width?: SelectWidth // trigger width: full (default), auto fits the label, sm/md/lg presets
  clearable?: boolean // shows a clear button beside the trigger when a value is selected (default: true)
  ariaLabel?: string // accessible name of the trigger when no visible label names it
  id?: string // id of the trigger, so a <label htmlFor> can name it; Form.Field supplies one
}

export type SelectSingleProps<
  T,
  InputValue = string,
  OutputValue = InputValue,
> = BaseSelectProps<T, OutputValue> &
  SelectDataProps<T> & {
    mode: 'single' // single selection mode
    value?: InputValue | null // controlled selected value
    defaultValue?: InputValue | null // uncontrolled initial value
    onChange?: (value: OutputValue | null) => void // fires on selection change
  }

export type SelectMultipleProps<
  T,
  InputValue = string,
  OutputValue = InputValue,
> = BaseSelectProps<T, OutputValue> &
  SelectDataProps<T> & {
    mode: 'multiple' // multiple selection mode
    value?: InputValue[] // controlled selected values
    defaultValue?: InputValue[] // uncontrolled initial values
    onChange?: (value: OutputValue[]) => void // fires on selection change
  }

export type SelectProps<
  T,
  InputValue = string,
  OutputValue = InputValue,
  K extends SelectMode = SelectMode,
> = K extends 'single'
  ? SelectSingleProps<T, InputValue, OutputValue>
  : K extends 'multiple'
    ? SelectMultipleProps<T, InputValue, OutputValue>
    : never
