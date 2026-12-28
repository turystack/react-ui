import {
  type CSSProperties,
  createContext,
  createElement,
  type ReactNode,
  useContext,
  useId,
  useLayoutEffect,
} from 'react'

/**
 * What a `Form.Field` hands the control inside it, so the label, the
 * description and the error reach the control without the author repeating an
 * id on both sides. Internal: the controls of this package read it through
 * `useFormFieldControl`; it is not exported from the package.
 */
/**
 * What a control that can carry a floating label tells its field: whether it
 * shows something where the resting label would sit — a value, or a piece of
 * its own (a country, a currency symbol, a step button, the date segments) —
 * whether it is multiline, so the label rests on its first line, and its
 * size: a `sm` control is too short for a label and a value on two lines, so
 * a field holding one keeps its label stacked above it.
 */
export type FormFieldFloating = {
  filled: boolean // a value or a piece of the control occupies the label's resting place
  multiline?: boolean // the label rests on the first line, not the middle
  size?: FormFieldControlSize // sm never floats; omitted reads as md
}

export type FormFieldControlSize = 'sm' | 'md' | 'lg'

export type FormFieldContextValue = {
  controlId: string // the id the field generated for its control
  claimControlId: (key: string) => boolean // the first control to ask takes controlId
  releaseControlId: (key: string) => void // the claimant unmounted
  describedBy?: string // ids of the description and the error, when rendered
  invalid: boolean // the field shows an error
  labelTextId?: string // id of the label's text, for a group's aria-labelledby
  registerControl: (id: string | null) => () => void // a control reports the id it rendered (null: a group, which a <label for> cannot name)
  reportFloating: (
    key: string,
    floating: FormFieldFloating | null,
  ) => () => void // a control says how it hosts a floating label (null: it cannot)
  labelResting: boolean // the field's floating label rests inside its empty control
  floatingLabel: ReactNode // the floating label, for the control that hosts it (null when stacked)
  floatingHost: string | null // the key of the control that hosts the floating label
}

export const FormFieldContext = createContext<FormFieldContextValue | null>(
  null,
)

/**
 * What a `Form.FieldSet` hands the groups inside it: the id of its legend, so
 * a Radio.Group or Checkbox.Group placed directly in the fieldset is named by
 * the legend without the screen repeating it as `ariaLabel`.
 */
export type FormFieldSetContextValue = {
  legendId?: string // id of the fieldset's <legend>, when it has one
}

export const FormFieldSetContext =
  createContext<FormFieldSetContextValue | null>(null)

/**
 * Cuts the field's wiring off below a group: the boxes of a Checkbox.Group or
 * the radios of a Radio.Group are not the field's control — the group is.
 */
export function FormFieldReset({ children }: { children: ReactNode }) {
  return createElement(
    FormFieldSetContext.Provider,
    {
      value: null,
    },
    createElement(
      FormFieldContext.Provider,
      {
        value: null,
      },
      children,
    ),
  )
}

type FormFieldControlInput = {
  id?: string // the control's explicit id — always wins over the field's
  describedBy?: string // the control's explicit aria-describedby — wins
  invalid?: boolean // the control's explicit aria-invalid — wins
}

type FormFieldControlOptions = {
  /**
   * A labelable element (input, textarea, button) takes the field's id and
   * reports it, so the `<label htmlFor>` follows it. A group (radio, checkbox
   * group) is not labelable: it takes no id and is named by `labelledBy`.
   */
  labelable?: boolean
  /**
   * Given, the control can carry the field's floating label (a text box, a
   * select trigger). Left out, it cannot — a checkbox, a switch, a slider —
   * and a field asked to float its label keeps it stacked above instead.
   */
  floating?: FormFieldFloating
}

export type FormFieldControl = {
  id?: string // explicit id, else the field's generated id (labelable only)
  describedBy?: string // explicit, else the field's description/error ids
  invalid?: boolean // explicit (false included), else true when the field shows an error
  labelledBy?: string // the field's label id, else the fieldset's legend id (for groups)
  inField: boolean // inside a Form.Field (not only a Form.FieldSet)
  labelResting: boolean // the field's label rests inside this control: show no placeholder
  labelFloating: boolean // the field's label floats inside this control: lay the value out under it
  floatingLabel: ReactNode // the label to render inside the control's box (null unless labelFloating)
}

/**
 * The control's side of Form.Field wiring: one call, and an explicit prop
 * always wins. Outside a Form.Field it returns the explicit values unchanged
 * (plus, inside a Form.FieldSet, the legend's id as `labelledBy`).
 */
export function useFormFieldControl(
  explicit: FormFieldControlInput,
  { floating, labelable = true }: FormFieldControlOptions = {},
): FormFieldControl {
  const field = useContext(FormFieldContext)
  const fieldSet = useContext(FormFieldSetContext)
  const key = useId()

  // The first wired control takes the field's id; a second control in the
  // same field gets an id of its own, so two never share one.
  let fieldId: string | undefined
  if (field && labelable && explicit.id === undefined) {
    const claimedFieldId = field.claimControlId(key)
    fieldId = claimedFieldId ? field.controlId : `${key}-control`
  }
  const id = explicit.id ?? fieldId
  const register = field?.registerControl
  const claim = field?.claimControlId
  const release = field?.releaseControlId
  const claimed = fieldId !== undefined && fieldId === field?.controlId

  // Reports what the label can point at: this control's id, or null for a
  // group — the label then drops its dangling `for` and names the group
  // through aria-labelledby instead.
  const target = labelable ? (id ?? null) : null
  useLayoutEffect(() => {
    if (!register) {
      return
    }
    return register(target)
  }, [register, target])

  // Holds the claim while mounted — re-taken on mount so a StrictMode
  // remount does not leave the field's id free for a second control.
  useLayoutEffect(() => {
    if (!claim || !release || !claimed) {
      return
    }
    claim(key)
    return () => release(key)
  }, [claim, release, key, claimed])

  // Tells the field whether this control can carry its floating label, and
  // whether a value or a piece of its own already sits where it would rest.
  const report = field?.reportFloating
  const floatable = floating !== undefined
  const filled = floating?.filled ?? false
  const multiline = floating?.multiline ?? false
  const size = floating?.size ?? 'md'
  useLayoutEffect(() => {
    if (!report) {
      return
    }
    return report(
      key,
      floatable
        ? {
            filled,
            multiline,
            size,
          }
        : null,
    )
  }, [report, key, floatable, filled, multiline, size])

  // Only the control the field picked hosts the label: two controls in one
  // field never both paint it.
  const hosts =
    floatable && field !== null && field.floatingHost === key
      ? field.floatingLabel !== null && field.floatingLabel !== undefined
      : false

  return {
    describedBy: explicit.describedBy ?? field?.describedBy,
    floatingLabel: hosts ? field?.floatingLabel : null,
    id,
    invalid: explicit.invalid ?? (field?.invalid ? true : undefined),
    inField: field !== null,
    labelFloating: hosts,
    labelledBy: field?.labelTextId ?? fieldSet?.legendId,
    labelResting: floatable && (field?.labelResting ?? false),
  }
}

/**
 * Where a floating label sits, in the box of the control that hosts it. The
 * control knows its own geometry — its size's height token, its inline
 * padding token, the width of its sections and pieces — so it hands the label
 * CSS lengths, never pixels it measured: a theme that changes
 * `--field-height-*` or `--field-inset-*` moves the label with the value.
 *
 * - `start` / `end`: from the box's left/right edge to where the value text
 *   starts/stops (border + inset, or border + a section's width)
 * - `top` / `restingTop`: the floated and the resting label's top edge
 * - `align`: `center` for a control that centres its value (NumberInput)
 */
export type FloatingLabelGeometry = {
  start: string
  end: string
  top: string
  restingTop: string
  align?: 'start' | 'center'
}

/** A field's border: the `border` utility every field box draws. */
export const FIELD_BORDER = '1px'

/** Border + the size's inline padding: where unsectioned text starts. */
export function fieldInset(size: FormFieldControlSize = 'md'): string {
  return `calc(${FIELD_BORDER} + var(--field-inset-${size}))`
}

/** Border + a section's reserved width: where text after a section starts. */
export function sectionInset(width: number | string): string {
  const length = typeof width === 'number' ? `${width}px` : width
  return `calc(${FIELD_BORDER} + ${length})`
}

/**
 * The geometry of a one-line control: the floated label and the value read as
 * one block centred in the box (`--field-height-<size>`), and the resting
 * label stands centred in it, where the value of an unfloated field sits.
 * The control lays its value out with `pt-(--field-label-line)`, so the value
 * line starts exactly where the floated label ends.
 */
export function oneLineFloating({
  align,
  end,
  offset = '0px',
  size = 'md',
  start,
}: {
  align?: 'start' | 'center'
  end: string
  offset?: string // how far the hosting element's top sits below the box's (a host inside the border)
  size?: FormFieldControlSize
  start: string
}): FloatingLabelGeometry {
  const height = `var(--field-height-${size})`
  return {
    align,
    end,
    restingTop: `calc((${height} - var(--field-value-line)) / 2 - ${offset})`,
    start,
    top: `calc((${height} - var(--field-label-line) - var(--field-value-line)) / 2 - ${offset})`,
  }
}

/**
 * The geometry of a multiline control: the floated label sits above the first
 * line, one padding below the top border. The resting label sits halfway
 * between the two lines it stands for, as a one-line field's does — on the
 * first line it would read low, the room above it being for a label that is
 * not there. The control pads its top by `padding + --field-label-line`, and
 * `room` is what it pads its bottom beyond `padding` (a counter's line).
 */
export function multilineFloating({
  end,
  padding,
  room = '0px',
  start,
}: {
  end: string
  padding: string
  room?: string
  start: string
}): FloatingLabelGeometry {
  return {
    end,
    restingTop: `calc(${FIELD_BORDER} + ${padding} + (var(--field-label-line) + ${room}) / 2)`,
    start,
    top: `calc(${FIELD_BORDER} + ${padding})`,
  }
}

/** The CSS variables the hosting box sets; the label's classes read them. */
export function floatingLabelStyle(
  geometry: FloatingLabelGeometry,
): CSSProperties {
  return {
    '--floating-label-end': geometry.end,
    '--floating-label-justify':
      geometry.align === 'center' ? 'center' : 'flex-start',
    '--floating-label-resting-top': geometry.restingTop,
    '--floating-label-start': geometry.start,
    '--floating-label-top': geometry.top,
  } as CSSProperties
}
