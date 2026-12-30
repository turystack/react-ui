import { Separator } from '@base-ui/react/separator'
import {
  Children,
  isValidElement,
  type PropsWithChildren,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import { ComposedLabel } from '@/components/label/label.composed'
import type { TooltipProps } from '@/components/tooltip'
import { Tooltip } from '@/components/tooltip'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Info } from '@/internal/icons'

import {
  FormFieldContext,
  type FormFieldContextValue,
  type FormFieldFloating,
  FormFieldSetContext,
  fieldInset,
  floatingLabelStyle,
  oneLineFloating,
} from './form.context'
import type {
  FormFieldGroupProps,
  FormFieldProps,
  FormFieldSeparatorProps,
  FormFieldSetProps,
  FormFieldTooltip,
  FormProps,
} from './form.types'

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const styles = tv({
  defaultVariants: {
    gap: 'md',
    invalid: false,
    legendVariant: 'legend',
    separatorSurface: 'background',
  },
  slots: {
    // Field wrapper — groups label + input + description + error
    field: [
      'form-field group/field flex w-full flex-col gap-2',
      '*:w-full [&>.sr-only]:w-auto',
    ],

    // Helper text below the input
    fieldDescription: [
      'form-field-description text-left font-normal text-muted-foreground text-sm leading-normal',
      '[&>a:hover]:text-primary [&>a]:underline [&>a]:underline-offset-4',
    ],

    // Error message
    fieldError: 'form-field-error font-normal text-destructive text-sm',

    // Stacked row of fields (e.g. first name + last name)
    fieldGroup:
      'form-field-group @container/field-group flex w-full flex-col gap-5',

    // The help button beside a label or legend: an icon, so it hugs it.
    // -my-1 keeps its 20px hit box from making the label row taller than a
    // label without help, so fields keep one rhythm.
    fieldHelp: [
      'form-field-help -my-1 inline-flex size-5 shrink-0 items-center justify-center rounded-sm',
      'text-muted-foreground outline-none transition-colors hover:text-foreground',
      'focus-visible:ring-3 focus-visible:ring-ring/50',
    ],

    // The Info icon the help button paints
    fieldHelpIcon: 'form-field-help-icon',

    // The label and its help button, on one line
    fieldLabelRow: 'form-field-label-row flex items-center gap-1.5',

    // Fieldset legend
    fieldLegend:
      'form-field-legend mb-1.5 flex items-center gap-1.5 font-medium',

    // Separator wrapper
    fieldSeparator: 'form-field-separator relative my-2 h-5 text-sm',

    // Separator inline text label
    fieldSeparatorContent: [
      'form-field-separator-content relative mx-auto block w-fit',
      'px-2',
      'text-center text-muted-foreground text-sm',
    ],

    // Separator line
    fieldSeparatorLine: [
      'form-field-separator-line absolute inset-x-0 top-1/2',
      'h-px bg-border',
    ],

    // Fieldset — groups related sections with legend
    fieldSet: 'form-field-set flex flex-col gap-4',

    // The control's box. A control of this package hosts the floating label
    // in its own box; this one hosts it only for a control the field does
    // not wire (a native <input>), with a md field's geometry.
    floatingControl: 'form-floating-control relative',

    // A floating field's hint line, under the control: the description, then
    // the explanation a stacked field would keep in a tooltip, written out.
    // The control keeps the field's whole width.
    floatingHint: 'form-floating-hint flex min-h-5 flex-col gap-0.5',

    // Each text on the hint line: it takes the line's width and wraps there.
    floatingHintText: 'form-floating-hint-text min-w-0 flex-1',

    // Inside the control's box, on the geometry its host hands it as CSS
    // variables (form.context.ts): floated, it sits on top of the value as one
    // block centred in the box; `data-resting` (the control empty and
    // unfocused) brings it down to where the value sits, standing in for the
    // placeholder. Its lane runs between the sections, never under them.
    floatingLabel: [
      'form-floating-label pointer-events-none absolute z-10 flex overflow-hidden whitespace-nowrap',
      'top-(--floating-label-top) left-(--floating-label-start) w-[calc(100%-var(--floating-label-start)-var(--floating-label-end))]',
      '[justify-content:var(--floating-label-justify,flex-start)]',
      'font-normal text-muted-foreground text-xs leading-(--field-label-line)',
      'transition-[top,font-size,line-height,color] duration-150',
      'group-focus-within/field:text-foreground',
      'data-resting:top-(--floating-label-resting-top) data-resting:text-sm data-resting:leading-(--field-value-line)',
    ],
    // A form stacks its fields: the vertical rhythm is the form's, so a
    // screen does not wrap its fields in a Flex to space them.
    root: 'form flex flex-col',
  },

  variants: {
    // The same scale as Flex's gap.
    gap: {
      lg: {
        root: 'gap-6',
      },
      md: {
        root: 'gap-4',
      },
      none: {
        root: 'gap-0',
      },
      sm: {
        root: 'gap-2',
      },
    },

    // While the label rests inside the control it stands in for the
    // placeholder. A control of this package drops its own; this hides the
    // one a native child carries. A control whose piece keeps the label up
    // never rests, so its placeholder stays.
    floating: {
      true: {
        field: [
          'data-label-resting:[&_input::placeholder]:opacity-0',
          'data-label-resting:[&_textarea::placeholder]:opacity-0',
        ],
      },
    },

    invalid: {
      true: {
        field: 'text-destructive',
        fieldDescription: 'text-destructive/80',
        floatingHintText: 'text-destructive/80',
        floatingLabel:
          'text-destructive group-focus-within/field:text-destructive',
      },
    },

    // Legend size — 'legend' for fieldset sections, 'label' for inline use
    legendVariant: {
      label: {
        fieldLegend: 'text-sm',
      },
      legend: {
        fieldLegend: 'text-base',
      },
    },
    separatorSurface: {
      background: {
        fieldSeparatorContent: 'bg-background',
      },
      card: {
        fieldSeparatorContent: 'bg-card',
      },
      transparent: {
        fieldSeparatorContent: 'bg-transparent',
      },
    },
  },
})

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function FormRoot(properties: PropsWithChildren<FormProps>) {
  const { children, gap, id, noValidate, onSubmit } = useComponentDefaults(
    'Form',
    properties,
  )
  const { root } = styles({
    gap,
  })

  return (
    <form
      className={root()}
      id={id}
      noValidate={noValidate}
      onSubmit={onSubmit}
    >
      {children}
    </form>
  )
}

/**
 * The id a direct child element already carries, so a control the field does
 * not wire (a native <input id>) keeps its label on the first render too.
 */
function childId(children: ReactNode): string | undefined {
  const only = Children.toArray(children).filter(isValidElement)
  const first = only.length === 1 ? only[0] : undefined
  const id = (first?.props as { id?: unknown } | undefined)?.id
  return typeof id === 'string' && id ? id : undefined
}

/**
 * The controls a field wires report the id they rendered; the label follows
 * the first one. Anything else in the field keeps the legacy target (`name`).
 * The first control to render also claims the field's generated id, so the
 * very first render (and a server render) already agrees with the label.
 */
function useRegisteredControl() {
  const controls = useRef<(string | null)[]>([])
  const [registered, setRegistered] = useState<string | null>()
  const claimant = useRef<string | null>(null)

  const claimControlId = useCallback((key: string) => {
    if (claimant.current === null) {
      claimant.current = key
    }
    return claimant.current === key
  }, [])

  const releaseControlId = useCallback((key: string) => {
    if (claimant.current === key) {
      claimant.current = null
    }
  }, [])

  const registerControl = useCallback((id: string | null) => {
    controls.current.push(id)
    setRegistered(controls.current[0])
    return () => {
      const at = controls.current.indexOf(id)
      if (at >= 0) {
        controls.current.splice(at, 1)
      }
      setRegistered(controls.current[0])
    }
  }, [])

  return {
    claimControlId,
    registered,
    registerControl,
    releaseControlId,
  }
}

type FloatingSummary = {
  filled: boolean // a control shows a value or a leading piece
  floatable: boolean // every control can carry a floating label
  host: string | null // the first control that can: it hosts the label in its box
  multiline: boolean // a control is multiline
  reported: boolean // at least one wired control reported
}

const NO_FLOATING_REPORT: FloatingSummary = {
  filled: false,
  floatable: true,
  host: null,
  multiline: false,
  reported: false,
}

/**
 * What the wired controls say about the floating label. The label floats only
 * when every control can carry it (a checkbox or a switch keeps it stacked,
 * and so does a `sm` control, too short for a label and a value on two
 * lines), stays up while any of them shows a value or a piece of its own, and
 * rests on the first line when one is multiline. The first control to report
 * hosts it.
 */
function useFloatingReports() {
  const reports = useRef(new Map<string, FormFieldFloating | null>())
  const [summary, setSummary] = useState(NO_FLOATING_REPORT)

  const summarize = useCallback(() => {
    const entries = [...reports.current.entries()]
    const values = entries.map(([, value]) => value)
    const next: FloatingSummary = {
      filled: values.some((value) => value?.filled === true),
      floatable: values.every((value) => value !== null && value.size !== 'sm'),
      host: entries.find(([, value]) => value !== null)?.[0] ?? null,
      multiline: values.some((value) => value?.multiline === true),
      reported: values.length > 0,
    }
    setSummary((previous) =>
      previous.filled === next.filled &&
      previous.floatable === next.floatable &&
      previous.host === next.host &&
      previous.multiline === next.multiline &&
      previous.reported === next.reported
        ? previous
        : next,
    )
  }, [])

  const reportFloating = useCallback(
    (key: string, floating: FormFieldFloating | null) => {
      reports.current.set(key, floating)
      summarize()
      return () => {
        reports.current.delete(key)
        summarize()
      }
    },
    [summarize],
  )

  return {
    reportFloating,
    summary,
  }
}

/**
 * The help beside a label or legend, shared by Field and FieldSet: a real
 * button (Tab reaches it, and it sits outside the <label>, so pressing it
 * never moves focus to the control) inside the package Tooltip, which opens
 * on hover and on focus. The explanation is also kept hidden in the DOM by
 * id, so the thing it explains is described by it without opening anything.
 */
function FormHelp({
  explanationId,
  subject,
  tooltip,
}: {
  explanationId: string
  subject?: string
  tooltip: FormFieldTooltip
}) {
  const labels = useTuryMessages()
  const { fieldHelp, fieldHelpIcon } = styles()
  const tooltipProps: TooltipProps =
    typeof tooltip === 'string'
      ? {
          content: tooltip,
        }
      : tooltip

  return (
    <>
      <Tooltip {...tooltipProps}>
        <button
          aria-describedby={explanationId}
          aria-label={
            subject ? labels.form.helpAbout(subject) : labels.form.help
          }
          className={fieldHelp()}
          data-testid="form-field-help"
          type="button"
        >
          <Info aria-hidden className={fieldHelpIcon()} size={14} />
        </button>
      </Tooltip>
      <span hidden id={explanationId}>
        {tooltipProps.content}
      </span>
    </>
  )
}

function FormField(properties: PropsWithChildren<FormFieldProps>) {
  const { children, description, error, label, labelFloating, name, tooltip } =
    useComponentDefaults('FormField', properties)
  const invalid = !!error

  const ref = useRef<HTMLDivElement>(null)
  // What a control the field does not wire (a native <input>) holds, read
  // from the DOM; a wired control reports its own.
  const [domFilled, setDomFilled] = useState(false)
  const [focused, setFocused] = useState(false)
  const { reportFloating, summary } = useFloatingReports()

  const baseId = useId()
  const controlId = `${baseId}-control`
  const labelId = `${baseId}-label`
  const descriptionId = description ? `${baseId}-description` : undefined
  const explanationId = tooltip ? `${baseId}-explanation` : undefined
  const errorId = error ? `${baseId}-error` : undefined
  const {
    claimControlId,
    registered: registeredId,
    registerControl,
    releaseControlId,
  } = useRegisteredControl()

  const describedByIds = [descriptionId, explanationId, errorId]
    .filter(Boolean)
    .join(' ')
  const describedBy = describedByIds || undefined

  const syncFilled = useCallback(() => {
    const control = ref.current?.querySelector<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >('input, textarea, select')
    setDomFilled(!!control && control.value !== '')
  }, [])

  useEffect(() => {
    if (labelFloating) {
      syncFilled()
    }
  }, [labelFloating, syncFilled])

  // The label floats only over a control that can carry it; a field of
  // checkboxes or a switch keeps it stacked even when the theme floats labels.
  const floats = !!labelFloating && summary.floatable
  const filled = summary.reported ? summary.filled : domFilled
  const labelResting = floats && !filled && !focused

  // React's focus events follow the component tree, portals included: focus
  // moving into a Select's popup leaves the field focused.
  const handleFocus = useCallback(() => setFocused(true), [])
  const handleBlur = useCallback((event: React.FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget
    if (next instanceof Node) {
      const stillInside = event.currentTarget.contains(next)
      if (stillInside) {
        return
      }
    }
    setFocused(false)
  }, [])

  const {
    field,
    fieldDescription,
    fieldError,
    fieldLabelRow,
    floatingControl,
    floatingHint,
    floatingHintText,
    floatingLabel,
  } = styles({
    floating: floats,
    invalid,
  })

  const labelConfig = label
    ? {
        ...(typeof label === 'string'
          ? {
              content: label,
            }
          : label),
      }
    : undefined

  // The label's target: an explicit `label.htmlFor`, else the id a wired
  // control reported (its explicit id or the one generated here) — none when
  // that control is a group, which names itself with aria-labelledby — else
  // an id a direct child carries, else the legacy `name`, else the generated id.
  const htmlFor =
    labelConfig?.htmlFor ??
    (registeredId === null
      ? undefined
      : (registeredId ?? childId(children) ?? name ?? controlId))
  const labelTextId = labelConfig ? (labelConfig.id ?? labelId) : undefined

  const renderedLabel = labelConfig && (
    <ComposedLabel
      {...labelConfig}
      className={floats ? floatingLabel() : undefined}
      htmlFor={htmlFor}
      id={labelTextId}
      multiline={floats && summary.multiline}
      resting={labelResting}
    >
      {labelConfig.content}
    </ComposedLabel>
  )

  // A wired control hosts the floating label in its own box, where it knows
  // its geometry; a control the field does not wire leaves it to the field.
  const controlHosts = floats && summary.host !== null
  const hostedLabel = controlHosts ? (renderedLabel ?? null) : null

  const context = useMemo<FormFieldContextValue>(
    () => ({
      claimControlId,
      controlId,
      describedBy,
      floatingHost: controlHosts ? summary.host : null,
      floatingLabel: hostedLabel,
      invalid,
      labelResting,
      labelTextId,
      registerControl,
      releaseControlId,
      reportFloating,
    }),
    [
      claimControlId,
      controlId,
      controlHosts,
      describedBy,
      hostedLabel,
      invalid,
      labelResting,
      labelTextId,
      registerControl,
      releaseControlId,
      reportFloating,
      summary.host,
    ],
  )

  const help = explanationId && tooltip && (
    <FormHelp
      explanationId={explanationId}
      subject={labelConfig?.content}
      tooltip={tooltip}
    />
  )

  const details = (
    <>
      {description && (
        <p className={fieldDescription()} id={descriptionId}>
          {description}
        </p>
      )}
      {error && (
        <div className={fieldError()} id={errorId} role="alert">
          {error}
        </div>
      )}
    </>
  )

  // Asked to float, the field keeps one shape whether or not its control can
  // carry the label: the control never moves in the tree (moving it would
  // remount it), only the label does — inside the control, or above it.
  // Floating, the explanation is not a tooltip: there is no label line to
  // hang a help button on, so its text is written on the hint line under the
  // control, after the description, always visible. The error comes last,
  // under the hint line, so the explanation stays readable while it shows.
  if (labelFloating) {
    const stackedLabel =
      help && !floats ? (
        <div className={fieldLabelRow()}>
          {renderedLabel}
          {help}
        </div>
      ) : (
        renderedLabel
      )

    const explanation =
      tooltip === undefined
        ? undefined
        : typeof tooltip === 'string'
          ? tooltip
          : tooltip.content

    const hint =
      floats && explanationId && explanation ? (
        <div className={floatingHint()} data-testid="form-field-hint">
          {description && (
            <p
              className={fieldDescription({
                className: floatingHintText(),
              })}
              id={descriptionId}
            >
              {description}
            </p>
          )}
          <p
            className={fieldDescription({
              className: floatingHintText(),
            })}
            id={explanationId}
          >
            {explanation}
          </p>
        </div>
      ) : null

    return (
      <FormFieldContext.Provider value={context}>
        <div
          className={field()}
          data-filled={floats && filled ? '' : undefined}
          data-label-floating={floats ? '' : undefined}
          data-label-resting={labelResting ? '' : undefined}
          onBlur={handleBlur}
          onFocus={handleFocus}
          onInput={syncFilled}
          ref={ref}
        >
          {!floats && stackedLabel}
          <div
            className={floatingControl()}
            style={
              floats && !controlHosts
                ? floatingLabelStyle(
                    oneLineFloating({
                      end: fieldInset(),
                      start: fieldInset(),
                    }),
                  )
                : undefined
            }
          >
            {children}
            {floats && !controlHosts && renderedLabel}
          </div>
          {hint ??
            (description && (
              <p className={fieldDescription()} id={descriptionId}>
                {description}
              </p>
            ))}
          {error && (
            <div className={fieldError()} id={errorId} role="alert">
              {error}
            </div>
          )}
        </div>
      </FormFieldContext.Provider>
    )
  }

  return (
    <FormFieldContext.Provider value={context}>
      <div className={field()}>
        {help ? (
          <div className={fieldLabelRow()}>
            {renderedLabel}
            {help}
          </div>
        ) : (
          renderedLabel
        )}
        {children}
        {details}
      </div>
    </FormFieldContext.Provider>
  )
}

function FormFieldGroup({ children }: PropsWithChildren<FormFieldGroupProps>) {
  const { fieldGroup } = styles()
  return <div className={fieldGroup()}>{children}</div>
}

function FormFieldSet({
  children,
  legend,
  tooltip,
}: PropsWithChildren<FormFieldSetProps>) {
  const { fieldSet, fieldLegend } = styles()
  const legendId = useId()
  const explanationId = useId()
  const fieldSetContext = useMemo(
    () => ({
      legendId: legend ? legendId : undefined,
    }),
    [legend, legendId],
  )

  // The help lives in the legend, so without a legend it has nowhere to go.
  const help = legend && tooltip ? tooltip : undefined

  return (
    <fieldset
      aria-describedby={help ? explanationId : undefined}
      className={fieldSet()}
    >
      {legend && (
        <legend className={fieldLegend()} id={legendId}>
          {legend}
          {help && (
            <FormHelp
              explanationId={explanationId}
              subject={legend}
              tooltip={help}
            />
          )}
        </legend>
      )}
      <FormFieldSetContext.Provider value={fieldSetContext}>
        {children}
      </FormFieldSetContext.Provider>
    </fieldset>
  )
}

function FormFieldSeparator({ children, surface }: FormFieldSeparatorProps) {
  const { fieldSeparator, fieldSeparatorLine, fieldSeparatorContent } = styles({
    separatorSurface: surface,
  })

  return (
    <div className={fieldSeparator()}>
      <Separator className={fieldSeparatorLine()} orientation="horizontal" />
      {children && <span className={fieldSeparatorContent()}>{children}</span>}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Compound export
// ---------------------------------------------------------------------------

const Form = Object.assign(FormRoot, {
  Field: FormField,
  FieldGroup: FormFieldGroup,
  FieldSeparator: FormFieldSeparator,
  FieldSet: FormFieldSet,
})

export { Form }
