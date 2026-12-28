import { Button as ButtonPrimitive } from '@base-ui/react'
import { useDebounceCallback } from '@turystack/react-hooks'
import { useRef, useState } from 'react'
import { IMaskInput } from 'react-imask'
import { tv } from 'tailwind-variants'
import { Button } from '@/components/button'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import { DropdownMenu } from '@/components/dropdown-menu'
import {
  FormFieldReset,
  fieldInset,
  floatingLabelStyle,
  oneLineFloating,
  sectionInset,
  useFormFieldControl,
} from '@/components/form/form.context'
import { useFormat } from '@/components/format-provider'
import { ComposedInput } from '@/components/input/input.composed'
import {
  DEBOUNCE_MILLISECONDS,
  DEFAULT_SECTION_WIDTH,
  inputShared,
} from '@/components/input/input.shared'
import { Loader } from '@/components/loader'
import { ComposedPopover } from '@/components/popover/popover.composed'
import type { TuryMessages } from '@/components/tury-messages-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import type { CurrencyFormat } from '@/internal/currency'
import { CURRENCY_CONFIGS, currencyFormatOf } from '@/internal/currency'
import { ChevronDown, X } from '@/internal/icons'
import { axes } from '@/support/utils'

import { buttonShared } from '../button/button.shared'
import type { InputSize } from '../input/input.types'
import type {
  Currency,
  CurrencyInputProps,
  CurrencyInputRangeProps,
  CurrencyInputRangeValue,
  CurrencyInputSingleProps,
} from './currency-input.types'

/**
 * Reads back exactly what the field displays: the marks are the locale's
 * (`currencyFormatOf`), the same ones the mask writes.
 */
function parseCurrencyValue(
  value: string,
  format: CurrencyFormat,
): number | null {
  if (!value) {
    return null
  }
  const ungrouped = format.thousandsSeparator
    ? value.split(format.thousandsSeparator).join('')
    : value
  const cleaned = ungrouped.replace(format.radix, '.')
  const amount = parseFloat(cleaned)
  const notANumber = Number.isNaN(amount)
  return notANumber ? null : Math.round(amount * 100)
}

const DECIMAL_KEYS = ['.', ',']

const rootStyles = tv({
  base: 'currency-input-root flex',
})

const triggerStyles = tv({
  base: [
    'currency-input-trigger',
    buttonShared({
      className:
        'gap-1 rounded-s-lg rounded-e-none border-r-0 bg-transparent px-3 focus:z-10 aria-expanded:border-ring aria-expanded:ring-3 aria-expanded:ring-ring/50 data-popup-open:border-ring data-popup-open:ring-3 data-popup-open:ring-ring/50 dark:bg-input/30',
      variant: 'outline',
    }),
  ],
  defaultVariants: {
    size: 'md',
  },
  variants: {
    size: {
      lg: 'h-(--field-height-lg)',
      md: 'h-(--field-height-md)',
      sm: 'h-(--field-height-sm)',
    } as Record<InputSize, string>,
  },
})

const symbolStyles = tv({
  base: 'currency-input-symbol inline-flex shrink-0 items-center justify-center border border-border bg-transparent px-3 font-medium text-muted-foreground text-sm dark:bg-input/30',
  defaultVariants: {
    position: 'start',
    size: 'md',
  },
  variants: {
    // Where the locale writes the symbol: before the amount (R$ 4.899,00) or
    // after it (4.899,00 €).
    position: {
      end: 'rounded-s-none rounded-e-lg border-l-0',
      start: 'rounded-s-lg rounded-e-none border-r-0',
    },
    size: {
      lg: 'h-(--field-height-lg)',
      md: 'h-(--field-height-md)',
      sm: 'h-(--field-height-sm)',
    } as Record<InputSize, string>,
  },
})

// The amount's own box, beside the symbol: it hosts a floating label, which
// starts where the amount starts.
const fieldWrapperStyles = tv({
  base: 'currency-input-field-wrapper relative flex w-full items-center',
})

const inputFieldStyles = tv({
  base: [
    'currency-input-field',
    'border border-input bg-transparent transition-colors',
    'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
    'disabled:pointer-events-none disabled:bg-input/50 disabled:opacity-50',
    'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
    'dark:bg-input/30 dark:disabled:bg-input/80',
    'dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40',
  ],
  defaultVariants: {
    position: 'start',
  },
  variants: {
    // The side the symbol takes; the field rounds the other one.
    position: {
      end: 'rounded-s-lg rounded-e-none',
      start: 'rounded-s-none rounded-e-lg',
    },
  },
})

const rangeStyles = tv({
  slots: {
    actions:
      'currency-input-actions flex items-center justify-end gap-2 border-border border-t bg-background px-3 py-2',
    clearTrigger:
      'currency-input-clear-trigger visible flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
    content:
      'currency-input-content flex flex-col gap-3 rounded-[inherit] bg-background p-3',
    fields: 'currency-input-fields grid grid-cols-2 gap-2',
    openTrigger: [
      'currency-input-open-trigger pointer-events-auto flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-md px-1',
      'font-medium text-muted-foreground text-sm leading-none outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50',
      'disabled:pointer-events-none disabled:cursor-not-allowed',
    ],
    rangeRoot: 'currency-input-range-root',
  },
  variants: {
    disabled: {
      true: {
        clearTrigger: 'invisible cursor-not-allowed opacity-50',
      },
    },
    hasValue: {
      false: {
        clearTrigger: 'invisible',
      },
    },
    // The field keeps a focus ring while its bounds are on screen.
    open: {
      true: { rangeRoot: 'border-ring ring-3 ring-ring/50' },
    },
  },
})

function formatCurrencyValue(
  cents: number | null | undefined,
  locale: string,
  currency: Currency,
): string {
  if (cents === null || cents === undefined) {
    return ''
  }

  return new Intl.NumberFormat(locale, {
    currency: CURRENCY_CONFIGS[currency].label,
    style: 'currency',
  }).format(cents / 100)
}

function formatCurrencyRange(
  range: CurrencyInputRangeValue | null | undefined,
  locale: string,
  currency: Currency,
  labels: TuryMessages['common'],
): string {
  if (!range) {
    return ''
  }

  const from = formatCurrencyValue(range.from, locale, currency)
  const to = formatCurrencyValue(range.to, locale, currency)

  if (from && to) {
    return `${from} ~ ${to}`
  }

  if (from) {
    return labels.from(from)
  }

  if (to) {
    return labels.upTo(to)
  }

  return ''
}

function normalizeRange(
  range: CurrencyInputRangeValue | null | undefined,
): CurrencyInputRangeValue | null {
  if (!range || (range.from == null && range.to == null)) {
    return null
  }

  return {
    from: range.from ?? null,
    to: range.to ?? null,
  }
}

function copyRange(
  range: CurrencyInputRangeValue | null | undefined,
): CurrencyInputRangeValue | null {
  const normalized = normalizeRange(range)

  if (!normalized) {
    return null
  }

  return {
    from: normalized.from,
    to: normalized.to,
  }
}

function CurrencySingleInput({
  mode: _mode,
  variant: explicitVariant,
  value,
  defaultValue,
  onChange,
  disabled,
  size,
  placeholder,
  leftSection,
  leftSectionWidth = DEFAULT_SECTION_WIDTH,
  rightSection,
  rightSectionWidth = DEFAULT_SECTION_WIDTH,
  loading,
  debounce,
  ariaLabel,
  'data-testid': testId = 'currency-input-field',
  id: explicitId,
  'aria-describedby': explicitDescribedBy,
  'aria-invalid': explicitInvalid,
  ...properties
}: CurrencyInputSingleProps) {
  // The app's locale writes the amount; the currency only names the symbol.
  const { currency: defaultCurrency, locale } = useFormat()
  const variant = explicitVariant ?? defaultCurrency
  const [internalCurrency, setInternalCurrency] = useState<Currency>(
    variant === 'any' ? defaultCurrency : variant,
  )

  const activeCurrency = variant === 'any' ? internalCurrency : variant
  const config = currencyFormatOf(locale, activeCurrency)
  const symbolPosition = variant === 'any' ? 'start' : config.symbolPosition

  const { field, section } = inputShared({
    size,
  })

  const effectiveRight = loading ? <Loader size="sm" /> : rightSection
  const hasLeft = Boolean(leftSection)
  const hasRight = Boolean(effectiveRight)

  const emitDebounced = useDebounceCallback(
    (next: number | null) => onChange?.(next),
    DEBOUNCE_MILLISECONDS,
  )

  const emitChange = (next: number | null) => {
    if (!onChange) {
      return
    }
    if (!debounce) {
      onChange(next)
      return
    }
    emitDebounced(next)
  }

  const formatNumber = (cents: number | null | undefined): string =>
    cents === null || cents === undefined
      ? ''
      : (cents / 100).toFixed(2).replace('.', config.radix)

  const [display, setDisplay] = useState<string>(() =>
    formatNumber(value !== undefined ? value : defaultValue),
  )

  const lastValueRef = useRef(value)
  if (value !== lastValueRef.current) {
    lastValueRef.current = value
    if (value !== undefined) {
      const parsed = parseCurrencyValue(display, config)
      if (value !== parsed) {
        setDisplay(formatNumber(value))
      }
    }
  }

  const lastConfigRef = useRef(config)
  if (config !== lastConfigRef.current) {
    const oldConfig = lastConfigRef.current
    lastConfigRef.current = config
    const parsed = parseCurrencyValue(display, oldConfig)
    if (parsed !== null) {
      setDisplay(formatNumber(parsed))
    }
  }

  // Form.Field's id, description/error ids and error state, unless given. A
  // symbol opening the field keeps a floating label up; a left section does
  // not — the label rests after it.
  const control = useFormFieldControl(
    {
      describedBy: explicitDescribedBy,
      id: explicitId,
      invalid: explicitInvalid,
    },
    {
      floating: {
        filled: display !== '' || symbolPosition === 'start',
        size: size ?? 'md',
      },
    },
  )

  const wrapperStyle = control.labelFloating
    ? floatingLabelStyle(
        oneLineFloating({
          end: hasRight ? sectionInset(rightSectionWidth) : fieldInset(size),
          size,
          start: hasLeft ? sectionInset(leftSectionWidth) : fieldInset(size),
        }),
      )
    : undefined

  // The DOM order is the reading order: the symbol is written before or after
  // the amount where the locale writes it, not moved there by CSS.
  const symbol =
    variant === 'any' ? (
      <DropdownMenu>
        <DropdownMenu.Trigger asChild>
          <ButtonPrimitive
            className={triggerStyles({
              size,
            })}
            data-testid="currency-input-variant-trigger"
            disabled={disabled}
            type="button"
          >
            {CURRENCY_CONFIGS[activeCurrency].label}
            <ChevronDown className="currency-input-trigger-icon size-4 opacity-50" />
          </ButtonPrimitive>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content sideOffset={4} width={100}>
          {(['brl', 'usd', 'eur'] as Currency[]).map((currencyOption) => (
            <DropdownMenu.CheckboxItem
              checked={internalCurrency === currencyOption}
              key={currencyOption}
              onCheckedChange={() => setInternalCurrency(currencyOption)}
            >
              {CURRENCY_CONFIGS[currencyOption].label}
            </DropdownMenu.CheckboxItem>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu>
    ) : (
      <span
        className={symbolStyles({
          className: disabled ? 'opacity-50' : undefined,
          position: symbolPosition,
          size,
        })}
        data-testid="currency-input-symbol"
      >
        {config.symbol}
      </span>
    )

  return (
    <div
      className={rootStyles()}
      data-testid="currency-input-root"
      data-variant={variant}
      {...axes(inputShared, {
        size,
      })}
    >
      {symbolPosition === 'start' && symbol}
      <div
        className={fieldWrapperStyles()}
        data-label-floating={control.labelFloating ? '' : undefined}
        style={wrapperStyle}
      >
        {hasLeft && (
          <span
            className={section({
              className: 'left-0 justify-center',
            })}
            data-testid="currency-input-section-left"
            style={{
              width: leftSectionWidth,
            }}
          >
            {leftSection}
          </span>
        )}
        <IMaskInput
          {...(properties as object)}
          aria-busy={loading || undefined}
          aria-describedby={control.describedBy}
          aria-invalid={control.invalid}
          aria-label={ariaLabel}
          className={field({
            className: inputFieldStyles({
              position: symbolPosition,
            }),
            floating: control.labelFloating,
          })}
          data-testid={testId}
          disabled={disabled || loading}
          id={control.id}
          mask={Number as unknown as string}
          normalizeZeros
          /**
           * The mask re-formats whatever it is handed, so it accepts on mount
           * and on every programmatic write. Only an accept carrying an input
           * event came from the person at the keyboard.
           */
          onAccept={(
            acceptedValue: string,
            _mask: unknown,
            event?: InputEvent,
          ) => {
            setDisplay(acceptedValue)
            if (event) {
              emitChange(parseCurrencyValue(acceptedValue, config))
            }
          }}
          // A dot or a comma typed as the decimal mark lands on the radix —
          // unless the locale groups with it: in pt-BR "4.899,00" the dot is
          // the thousands mark the field itself displays.
          mapToRadix={DECIMAL_KEYS.filter(
            (key) => key !== config.thousandsSeparator,
          )}
          padFractionalZeros
          // A resting floating label stands in for the placeholder.
          placeholder={control.labelResting ? undefined : placeholder}
          radix={config.radix}
          scale={2}
          style={{
            ...(hasLeft
              ? {
                  paddingLeft: leftSectionWidth,
                }
              : {}),
            ...(hasRight
              ? {
                  paddingRight: rightSectionWidth,
                }
              : {}),
          }}
          thousandsSeparator={config.thousandsSeparator}
          value={display}
        />
        {hasRight && (
          <span
            className={section({
              className: 'pointer-events-auto right-0 justify-center',
            })}
            data-testid="currency-input-section-right"
            style={{
              width: rightSectionWidth,
            }}
          >
            {effectiveRight}
          </span>
        )}
        {control.floatingLabel}
      </div>
      {symbolPosition === 'end' && symbol}
    </div>
  )
}

function CurrencyRangeInput({
  mode: _mode,
  variant: explicitVariant,
  value,
  defaultValue,
  onChange,
  disabled,
  size,
  placeholder,
  fromPlaceholder,
  toPlaceholder,
  onClick,
  ...properties
}: CurrencyInputRangeProps) {
  const labels = useTuryMessages()
  const [open, setOpen] = useState(false)
  const fieldRef = useRef<HTMLInputElement>(null)
  const [internalRange, setInternalRange] = useState<
    CurrencyInputRangeValue | null | undefined
  >(defaultValue)
  const [draftRange, setDraftRange] = useState<CurrencyInputRangeValue | null>(
    copyRange(defaultValue),
  )

  const { currency: defaultCurrency, locale } = useFormat()
  const variant = explicitVariant ?? defaultCurrency
  const config = currencyFormatOf(locale, variant)
  const isControlled = value !== undefined
  const selectedRange = isControlled ? value : internalRange
  const displayValue = formatCurrencyRange(
    selectedRange,
    locale,
    variant,
    labels.common,
  )
  const hasValue = !!displayValue
  const { actions, clearTrigger, content, fields, openTrigger, rangeRoot } =
    rangeStyles({ open })

  function commit(nextRange: CurrencyInputRangeValue | null | undefined) {
    const normalized = normalizeRange(nextRange)

    if (!isControlled) {
      setInternalRange(normalized)
    }

    onChange?.(normalized)
  }

  function handleOpenChange(nextOpen: boolean) {
    if (disabled) {
      return
    }

    if (nextOpen) {
      setDraftRange(copyRange(selectedRange))
    }

    setOpen(nextOpen)
  }

  function handleFromChange(nextValue: number | null) {
    setDraftRange((current) => ({
      ...(current ?? {}),
      from: nextValue,
    }))
  }

  function handleToChange(nextValue: number | null) {
    setDraftRange((current) => ({
      ...(current ?? {}),
      to: nextValue,
    }))
  }

  function handleCancel() {
    setDraftRange(copyRange(selectedRange))
    setOpen(false)
  }

  function handleConfirm() {
    commit(draftRange)
    setOpen(false)
  }

  function handleClear() {
    commit(null)
    setDraftRange(null)
    setOpen(false)
  }

  /*
    The button that opens the bounds (it shows the currency symbol) and the
    clear button are siblings on either side of the field, each a real
    <button> with its own name — nothing interactive sits inside anything
    else. The popup is anchored to the field, not to the small button that
    opens it, so it still opens under the whole field.
  */
  return (
    <ComposedInput
      {...properties}
      disabled={disabled}
      fieldClass={rangeRoot()}
      // The button that opens the bounds shows the symbol: a piece of the
      // range, so a floating label stays up over it.
      labelPinned
      leftSection={
        <ComposedPopover
          align="start"
          anchor={fieldRef}
          asChild
          content={
            // The minimum/maximum fields are the popup's, not the Form.Field's
            // control — the range's own field is.
            <FormFieldReset>
              <div className={content()}>
                <div className={fields()}>
                  <CurrencySingleInput
                    disabled={disabled}
                    onChange={handleFromChange}
                    placeholder={
                      fromPlaceholder ?? labels.currencyInput.minimum
                    }
                    size={size}
                    value={draftRange?.from ?? null}
                    variant={variant}
                  />
                  <CurrencySingleInput
                    disabled={disabled}
                    onChange={handleToChange}
                    placeholder={toPlaceholder ?? labels.currencyInput.maximum}
                    size={size}
                    value={draftRange?.to ?? null}
                    variant={variant}
                  />
                </div>
              </div>
              <div className={actions()}>
                <Button
                  disabled={disabled}
                  onClick={handleCancel}
                  size="sm"
                  variant="ghost"
                >
                  {labels.common.cancel}
                </Button>
                <Button disabled={disabled} onClick={handleConfirm} size="sm">
                  {labels.common.apply}
                </Button>
              </div>
            </FormFieldReset>
          }
          onOpenChange={handleOpenChange}
          open={open}
          popupClassName="currency-input-popup min-w-72 overflow-hidden p-0"
          side="bottom"
          sideOffset={8}
        >
          <button
            aria-label={labels.currencyInput.open}
            className={openTrigger()}
            disabled={disabled}
            type="button"
          >
            <span className="currency-input-symbol">{config.symbol}</span>
          </button>
        </ComposedPopover>
      }
      onClick={(event) => {
        onClick?.(event)
        handleOpenChange(true)
      }}
      placeholder={placeholder ?? labels.currencyInput.rangePlaceholder}
      readOnly
      ref={fieldRef}
      rightSection={
        <ButtonPrimitive
          aria-label={labels.common.clear}
          className={clearTrigger({
            disabled,
            hasValue,
          })}
          disabled={disabled}
          onClick={handleClear}
          tabIndex={hasValue && !disabled ? 0 : -1}
          type="button"
        >
          <X className="currency-input-clear-icon size-4" />
        </ButtonPrimitive>
      }
      size={size}
      value={displayValue}
    />
  )
}

function CurrencyInput(properties: CurrencyInputProps) {
  // The amount is an Input's field: it takes Input's default size. `variant`
  // here is the currency, never Input's look.
  const { size } = useComponentDefaults('Input', {
    size: properties.size,
  })

  if (properties.mode === 'range') {
    return <CurrencyRangeInput {...properties} size={size} />
  }

  return <CurrencySingleInput {...properties} size={size} />
}

export { CurrencyInput }
