import { NumberField } from '@base-ui/react/number-field'
import { useState } from 'react'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import {
  FIELD_BORDER,
  floatingLabelStyle,
  oneLineFloating,
  useFormFieldControl,
} from '@/components/form/form.context'
import { useFormat } from '@/components/format-provider'
import { DisabledReason } from '@/components/tooltip/tooltip.composed'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Minus, Plus } from '@/internal/icons'
import { axes } from '@/support/utils'

import type { NumberInputProps } from './number-input.types'

const numberInput = tv({
  defaultVariants: {
    floating: false,
    size: 'md',
  },
  slots: {
    stepButton: [
      'number-input-step-button flex shrink-0 cursor-pointer items-center border-input px-2',
      'bg-transparent text-muted-foreground transition-colors',
      'hover:bg-muted hover:text-foreground',
      'disabled:pointer-events-none disabled:opacity-50',
    ],
    field: [
      'number-input-field h-full w-full min-w-0 border-none bg-transparent',
      'py-1 text-center text-base outline-none md:text-sm',
      'placeholder:text-muted-foreground',
      'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
    ],
    group: [
      'number-input-group flex w-full overflow-hidden rounded-lg border border-input',
      // A blocked Decrease sits in its reason's wrapper; the wrapper is what
      // the group orders, so it takes the stepper's place before the field.
      '*:data-[reason-slot=number-input-decrement]:order-first',
      'bg-transparent transition-colors',
      'has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
      'data-disabled:pointer-events-none data-disabled:bg-input/50 data-disabled:opacity-50',
      'dark:bg-input/30 dark:data-disabled:bg-input/80',
    ],
    // The box the value sits in, between the steppers: it hosts a floating
    // label, centred over the centred value.
    fieldBox: 'number-input-field-box relative flex min-w-0 flex-1',
    root: 'number-input-root relative flex w-full items-center',
  },
  variants: {
    size: {
      lg: {
        field: 'px-(--field-inset-lg)',
        group: 'h-(--field-height-lg)',
      },
      md: {
        field: 'px-(--field-inset-md)',
        group: 'h-(--field-height-md)',
      },
      sm: {
        field: 'px-(--field-inset-sm)',
        group: 'h-(--field-height-sm)',
      },
    },
    // Last, so it wins over the field's padding: the value lines up under
    // the floating label's line; the steppers stay centred in the box.
    floating: {
      false: {},
      true: {
        field: 'pt-(--field-label-line) pb-0 leading-(--field-value-line)',
      },
    },
  },
})

function NumberInput(properties: NumberInputProps) {
  const {
    id,
    name,
    form,
    ariaLabel,
    'aria-invalid': ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    required,
    readOnly,
    value,
    defaultValue,
    onChange,
    step = 1,
    min,
    max,
    size,
    disabled,
    placeholder,
    grouping = true,
    decrementDisabledReason,
    incrementDisabledReason,
  } = useComponentDefaults('NumberInput', properties)
  const labels = useTuryMessages()
  const { locale } = useFormat()
  // Form.Field's id, description/error ids and error state, unless given.
  // The steppers frame the value, so a floating label stays up, centred over
  // it.
  const control = useFormFieldControl(
    {
      describedBy: ariaDescribedBy,
      id,
      invalid: ariaInvalid,
    },
    {
      floating: {
        filled: true,
        size: size ?? 'md',
      },
    },
  )
  // The group of field + steppers carries role="group" only when something
  // names it: an explicit ariaLabel, else the Form.Field's label. With no
  // name it stays a plain wrapper — an unnamed group is noise to a screen
  // reader, and the field inside is what is labelled.
  const groupLabelledBy =
    ariaLabel === undefined && control.inField ? control.labelledBy : undefined
  const groupNamed = ariaLabel !== undefined || groupLabelledBy !== undefined
  const [displayValue, setDisplayValue] = useState<number | null | undefined>(
    undefined,
  )
  const { root, group, field, fieldBox, stepButton } = numberInput({
    floating: control.labelFloating,
    size,
  })
  const resolvedSize = size ?? 'md'
  // The box sits inside the group's border, so its top is one border down.
  const fieldBoxStyle = control.labelFloating
    ? floatingLabelStyle(
        oneLineFloating({
          align: 'center',
          end: `var(--field-inset-${resolvedSize})`,
          offset: FIELD_BORDER,
          size: resolvedSize,
          start: `var(--field-inset-${resolvedSize})`,
        }),
      )
    : undefined

  const resolvedFormat: Intl.NumberFormatOptions | undefined = grouping
    ? undefined
    : {
        useGrouping: false,
      }

  const resolvedValue = displayValue !== undefined ? displayValue : value
  // The value the steppers are judged against: the controlled one, else the
  // last one the field reported.
  const [reportedValue, setReportedValue] = useState<number | null>(
    defaultValue ?? null,
  )
  const currentValue =
    resolvedValue !== undefined ? resolvedValue : reportedValue
  const steppable = !(disabled || readOnly) && currentValue !== null
  const atMinimum =
    steppable && min !== undefined && (currentValue as number) <= min
  const atMaximum =
    steppable && max !== undefined && (currentValue as number) >= max
  const formatBound = (bound: number) =>
    new Intl.NumberFormat(locale, resolvedFormat).format(bound)
  // A stepper the bound blocks says why — the app's words, else the label's.
  const decrementReason =
    atMinimum && min !== undefined
      ? (decrementDisabledReason ??
        labels.numberInput.atMinimum(formatBound(min)))
      : undefined
  const incrementReason =
    atMaximum && max !== undefined
      ? (incrementDisabledReason ??
        labels.numberInput.atMaximum(formatBound(max)))
      : undefined

  function handleValueChange(nextValue: number | null) {
    setReportedValue(nextValue)

    if (nextValue === null) {
      setDisplayValue(null)
      onChange?.(null)
      return
    }

    setDisplayValue(undefined)
    onChange?.(nextValue)
  }

  function handleValueCommitted(nextValue: number | null) {
    if (nextValue === null) {
      return
    }

    setDisplayValue(undefined)
  }

  /**
   * On its first focus the primitive moves the caret to the end, which drops
   * the selection Tab makes: typing "8" over "10" would leave 108. What came
   * in selected stays selected; only a caret left at the start, as a script's
   * focus leaves it, goes to the end.
   */
  const handleFocus: NonNullable<NumberField.Input.Props['onFocus']> = (
    event,
  ) => {
    const { currentTarget } = event

    event.preventBaseUIHandler()
    queueMicrotask(() => {
      if (currentTarget.selectionEnd === 0) {
        const { length } = currentTarget.value

        currentTarget.setSelectionRange(length, length)
      }
    })
  }

  return (
    <div
      className={root()}
      {...axes(numberInput, {
        size,
      })}
      data-testid="number-input-root"
    >
      <NumberField.Root
        className="number-input-control w-full"
        defaultValue={defaultValue ?? undefined}
        disabled={disabled}
        form={form}
        format={resolvedFormat}
        id={control.id}
        // The field would parse in the browser's language: "1,5" typed in a pt-BR app reads 15 on an English one.
        locale={locale}
        max={max}
        min={min}
        name={name}
        onValueChange={handleValueChange}
        onValueCommitted={handleValueCommitted}
        readOnly={readOnly}
        required={required}
        // A step of 1 only moves the steppers: as the field's own rule, the browser would refuse the submit of a typed 1.5 and say nothing.
        step={step === 1 ? 'any' : step}
        value={resolvedValue}
      >
        <NumberField.Group
          aria-label={ariaLabel}
          aria-labelledby={groupLabelledBy}
          className={group()}
          data-disabled={disabled ? '' : undefined}
          data-testid="number-input-group"
          role={groupNamed ? 'group' : undefined}
        >
          {/*
            The field first in the DOM, the Decrease button drawn before it by
            `order-first`. A <label> wrapping this input hands its name and its
            clicks to the first labelable element inside it — which was the
            Decrease button, so a labelled NumberInput had an unnamed field and
            a caption that focused "−". The buttons are out of the tab order,
            so moving them changes nothing for the keyboard.
          */}
          <span
            className={fieldBox()}
            data-label-floating={control.labelFloating ? '' : undefined}
            style={fieldBoxStyle}
          >
            <NumberField.Input
              aria-describedby={control.describedBy}
              aria-invalid={control.invalid || undefined}
              aria-label={ariaLabel}
              className={field()}
              data-testid="number-input-field"
              onFocus={handleFocus}
              placeholder={placeholder}
            />
            {control.floatingLabel}
          </span>
          <DisabledReason
            reason={decrementReason}
            slot="number-input-decrement"
          >
            {(a11y) => (
              <NumberField.Decrement
                {...a11y}
                aria-label={labels.numberInput.decrement}
                className={stepButton({
                  className: 'order-first border-r',
                })}
                data-testid="number-input-decrement"
              >
                <Minus size={14} />
              </NumberField.Decrement>
            )}
          </DisabledReason>
          <DisabledReason reason={incrementReason}>
            {(a11y) => (
              <NumberField.Increment
                {...a11y}
                aria-label={labels.numberInput.increment}
                className={stepButton({
                  className: 'border-l',
                })}
                data-testid="number-input-increment"
              >
                <Plus size={14} />
              </NumberField.Increment>
            )}
          </DisabledReason>
        </NumberField.Group>
      </NumberField.Root>
    </div>
  )
}

export { NumberInput }
