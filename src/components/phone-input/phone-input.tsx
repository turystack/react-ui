import { Button } from '@base-ui/react/button'
import { useDebounceCallback } from '@turystack/react-hooks'
import * as React from 'react'
import * as RPNInput from 'react-phone-number-input'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import { useFormat } from '@/components/format-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { ChevronDown } from '@/internal/icons'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/shadcn/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/shadcn/popover'
import { ScrollArea } from '@/shadcn/scroll-area'
import { axes } from '@/support/utils'

import { buttonShared } from '../button/button.shared'
import { ComposedInput } from '../input/input.composed'
import { DEBOUNCE_MILLISECONDS, inputShared } from '../input/input.shared'
import type { InputProps, InputSize } from '../input/input.types'
import type { PhoneInputProps, PhoneValue } from './phone-input.types'
import {
  getPhoneInputValue,
  getPhoneValue,
  rememberTyped,
  typedKeyOf,
} from './phone-input.utils'

const rootStyles = tv({
  base: 'phone-input-root flex',
})

const triggerStyles = tv({
  base: [
    'phone-input-trigger',
    buttonShared({
      className:
        'gap-1 rounded-s-lg rounded-e-none border-r-0 px-3 focus:z-10 aria-expanded:border-ring aria-expanded:ring-3 aria-expanded:ring-ring/50 data-popup-open:border-ring data-popup-open:ring-3 data-popup-open:ring-ring/50',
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

const inputFieldStyles = tv({
  base: 'phone-input-field rounded-s-none rounded-e-lg',
})

const flagStyles = tv({
  base: 'phone-input-flag [&>svg]:!h-4 [&>svg]:!w-6 flex h-4 w-6 overflow-hidden rounded-sm bg-foreground/20',
})

const itemStyles = tv({
  base: 'phone-input-option gap-2 [&>svg:last-child]:hidden',
  defaultVariants: {
    selected: false,
  },
  variants: {
    selected: {
      true: 'bg-muted text-foreground',
    },
  },
})

const chevronStyles = tv({
  base: 'phone-input-chevron -mr-2 size-4',
  defaultVariants: {
    disabled: false,
  },
  variants: {
    disabled: {
      false: 'opacity-50',
      true: 'opacity-30',
    },
  },
})

/** What react-phone-number-input injects on top of the field's own props. */
type RpnInjectedProps = {
  [attribute: string]: unknown
  onChange?: React.ChangeEventHandler<HTMLInputElement>
}

const PhoneInput = React.forwardRef<
  React.ElementRef<typeof RPNInput.default>,
  PhoneInputProps
>((phoneProperties, ref) => {
  // The field is an Input, and the country select stands beside it at the
  // same size: both follow Input's defaults.
  const {
    debounce,
    defaultValue,
    loading,
    onChange,
    size,
    variant,
    value,
    ...properties
  } = useComponentDefaults('Input', phoneProperties)
  const valueCountry = value?.iso as RPNInput.Country | undefined
  const defaultValueCountry = defaultValue?.iso as RPNInput.Country | undefined
  const inputValue = getPhoneInputValue(value)

  /**
   * react-phone-number-input has no `defaultValue`: it keeps the number in
   * its own state and re-reads `value` only when that prop itself changes,
   * so seeding `value` once and never moving it again is what an
   * uncontrolled field looks like from here.
   */
  const initialValueRef = React.useRef(getPhoneInputValue(defaultValue))

  const selectedCountryRef = React.useRef<RPNInput.Country | undefined>(
    valueCountry ?? defaultValueCountry,
  )

  /**
   * What the field itself typed for each value it emitted. A controlled
   * value read back as `ddi + number` loses what the person is still typing
   * (a dialling code with no number yet, a country picked before its digits)
   * and sends the field back to the default country; the value it emitted
   * returns the text that produced it instead. Matched by content, not by
   * reference: a form library hands back a copy of what it was given; and
   * only the last few are kept, enough to span a debounced emission.
   */
  const typedRef = React.useRef(new Map<string, string>())
  const typed = value ? typedRef.current.get(typedKeyOf(value)) : undefined

  const emitDebounced = useDebounceCallback(
    (next: PhoneValue | null) => onChange?.(next),
    DEBOUNCE_MILLISECONDS,
  )

  /**
   * The delay sits on the way out rather than on the inner field: the
   * formatter reads back everything it emits, so holding the field's own
   * onChange would strip the number down to its last keystroke.
   */
  const emitChange = (next: PhoneValue | null) => {
    if (!onChange) {
      return
    }
    if (!debounce) {
      onChange(next)
      return
    }
    emitDebounced(next)
  }

  /**
   * react-phone-number-input renders this with the field's native props
   * (value, onChange, type="tel", autoComplete, the consumer's id/name/aria…)
   * — plumbing between two components, not a contract. The class and style
   * it may inject are dropped so the field keeps its own look (PROP-1).
   */
  const inputComponent = React.useCallback(
    ({
      className: _injectedClass,
      style: _injectedStyle,
      onChange: rpnOnChange,
      ...inputProps
    }: InputProps & RpnInjectedProps) => (
      <ComposedInput
        fieldClass={inputFieldStyles()}
        // The country select opens the field, where a floating label
        // would rest: the label stays up over it.
        labelPinned
        loading={loading}
        onChange={(nextValue) =>
          rpnOnChange?.({
            target: {
              value: nextValue ?? '',
            },
          } as React.ChangeEvent<HTMLInputElement>)
        }
        ref={ref as React.Ref<HTMLInputElement>}
        size={size}
        variant={variant}
        {...inputProps}
      />
    ),
    [size, variant, ref, loading],
  )

  const { locale } = useFormat()
  const countryNames = React.useMemo(() => countryNamesOf(locale), [locale])

  const countrySelectComponent = React.useCallback(
    (selectProps: CountrySelectBaseProps) => (
      <CountrySelect {...selectProps} size={size} />
    ),
    [size],
  )

  return (
    <RPNInput.default
      {...properties}
      // After the spread: the root's look is its own, whatever arrives at
      // runtime (PROP-1).
      className={rootStyles()}
      // The container takes no props of its own beyond these: everything
      // else the library spreads onto the field.
      containerComponentProps={axes(inputShared, {
        size,
        variant,
      })}
      countrySelectComponent={countrySelectComponent}
      flagComponent={FlagComponent}
      inputComponent={inputComponent}
      labels={countryNames}
      locales={locale}
      onChange={(phoneNumber) => {
        const next = phoneNumber
          ? getPhoneValue(phoneNumber, selectedCountryRef.current)
          : null

        if (next && phoneNumber) {
          rememberTyped(typedRef.current, typedKeyOf(next), phoneNumber)
        }

        emitChange(next)
      }}
      onCountryChange={(country) => {
        selectedCountryRef.current = country
      }}
      smartCaret={false}
      value={
        value === undefined ? initialValueRef.current : (typed ?? inputValue)
      }
    />
  )
})
PhoneInput.displayName = 'PhoneInput'

/**
 * The countries named in the language of the app, so a search finds "Alemanha"
 * where the reader says it. The library ships English, which is left as it is.
 */
function countryNamesOf(locale: string): RPNInput.Props<object>['labels'] {
  if (new Intl.Locale(locale).language === 'en') {
    return undefined
  }

  const names = new Intl.DisplayNames(locale, {
    type: 'region',
  })

  return Object.fromEntries(
    RPNInput.getCountries().map((country) => [
      country,
      names.of(country) ?? country,
    ]),
  )
}

type CountryEntry = {
  label: string
  value: RPNInput.Country | undefined
}

type CountrySelectBaseProps = {
  disabled?: boolean
  onChange: (country: RPNInput.Country) => void
  options: CountryEntry[]
  value: RPNInput.Country
}

type CountrySelectProps = CountrySelectBaseProps & {
  size?: InputSize
}

const CountrySelect = ({
  disabled,
  onChange,
  options: countryList,
  size,
  value: selectedCountry,
}: CountrySelectProps) => {
  const labels = useTuryMessages()
  const scrollAreaRef = React.useRef<HTMLDivElement>(null)
  const [searchValue, setSearchValue] = React.useState('')
  const [isOpen, setIsOpen] = React.useState(false)

  const selectedLabel =
    countryList.find((countryOption) => countryOption.value === selectedCountry)
      ?.label ?? selectedCountry

  return (
    <Popover
      modal
      onOpenChange={(open) => {
        setIsOpen(open)
        if (open) {
          setSearchValue('')
        }
      }}
      open={isOpen}
    >
      <PopoverTrigger
        render={
          <Button
            aria-label={labels.phoneInput.country}
            className={triggerStyles({
              size,
            })}
            disabled={disabled}
            type="button"
          >
            <FlagComponent
              country={selectedCountry}
              countryName={selectedLabel}
            />
            <ChevronDown
              className={chevronStyles({
                disabled,
              })}
            />
          </Button>
        }
      />
      <PopoverContent className="phone-input-popover w-75 p-0">
        <Command>
          <CommandInput
            onValueChange={(value) => {
              setSearchValue(value)
              setTimeout(() => {
                if (scrollAreaRef.current) {
                  const viewportElement = scrollAreaRef.current.querySelector(
                    '[data-slot="scroll-area-viewport"]',
                  )
                  if (viewportElement) {
                    viewportElement.scrollTop = 0
                  }
                }
              }, 0)
            }}
            placeholder={labels.phoneInput.search}
            value={searchValue}
          />
          <CommandList>
            <ScrollArea
              className="phone-input-country-list h-72"
              ref={scrollAreaRef}
            >
              <CommandEmpty>{labels.phoneInput.empty}</CommandEmpty>
              <CommandGroup>
                {countryList.map(({ value, label }) =>
                  value ? (
                    <CountrySelectOption
                      country={value}
                      countryName={label}
                      key={value}
                      onChange={onChange}
                      onSelectComplete={() => setIsOpen(false)}
                      selectedCountry={selectedCountry}
                    />
                  ) : null,
                )}
              </CommandGroup>
            </ScrollArea>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

interface CountrySelectOptionProps extends RPNInput.FlagProps {
  onChange: (country: RPNInput.Country) => void
  onSelectComplete: () => void
  selectedCountry: RPNInput.Country
}

const CountrySelectOption = ({
  country,
  countryName,
  onChange,
  onSelectComplete,
  selectedCountry,
}: CountrySelectOptionProps) => {
  const handleSelect = () => {
    onChange(country)
    onSelectComplete()
  }

  return (
    <CommandItem
      className={itemStyles({
        selected: country === selectedCountry,
      })}
      onSelect={handleSelect}
    >
      <FlagComponent country={country} countryName={countryName} />
      <span className="phone-input-option-label flex-1 text-sm">
        {countryName}
      </span>
      <span className="phone-input-option-code w-12 shrink-0 text-right text-foreground/50 text-sm tabular-nums">{`+${RPNInput.getCountryCallingCode(country)}`}</span>
    </CommandItem>
  )
}

const Flag = React.lazy(() => import('./phone-input.flag'))

const FlagComponent = ({ country, countryName }: RPNInput.FlagProps) => (
  <span className={flagStyles()}>
    {country && (
      <React.Suspense>
        <Flag country={country} countryName={countryName} />
      </React.Suspense>
    )}
  </span>
)

export { PhoneInput }
