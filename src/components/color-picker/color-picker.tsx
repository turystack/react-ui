import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import {
  forwardRef,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useState,
} from 'react'
import { tv } from 'tailwind-variants'
import { useComponentDefaults } from '@/components/component-defaults-provider'
import {
  fieldInset,
  floatingLabelStyle,
  oneLineFloating,
  useFormFieldControl,
} from '@/components/form/form.context'
import { usePortalContainer } from '@/components/portal-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Check, ChevronDown } from '@/internal/icons'
import { axes } from '@/support/utils'

import type { ColorPickerProps } from './color-picker.types'

export const DEFAULT_COLORS = [
  '#000000',
  '#404040',
  '#808080',
  '#ffffff',
  '#ef4444',
  '#f97316',
  '#eab308',
  '#84cc16',
  '#22c55e',
  '#10b981',
  '#14b8a6',
  '#06b6d4',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#ec4899',
] as const

const TRANSPARENT_VALUE = 'transparent'

const HEX_REGEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i
const TRANSPARENT_PATTERN =
  'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 8px 8px'

function normalizeHex(input: string): string | null {
  if (!input) {
    return null
  }
  const trimmed = input.trim().toLowerCase()
  if (trimmed === TRANSPARENT_VALUE) {
    return TRANSPARENT_VALUE
  }
  const match = trimmed.match(HEX_REGEX)
  if (!match) {
    return null
  }
  const hex = match[1]
  if (hex.length === 3) {
    return `#${hex[0]}${hex[0]}${hex[1]}${hex[1]}${hex[2]}${hex[2]}`
  }
  return `#${hex}`
}

/** The swatch's side per size and the gap after it (`gap-2`). */
const SWATCH_SIZE = {
  lg: '1.25rem',
  md: '1.125rem',
  sm: '1rem',
} as const
const TRIGGER_GAP = '0.5rem'

const colorPicker = tv({
  defaultVariants: {
    floating: false,
    size: 'md',
    triggerVariant: 'input',
  },
  slots: {
    checkIcon: 'color-picker-check-icon size-3.5 text-white drop-shadow-sm',
    chevron:
      'color-picker-chevron ml-auto size-4 shrink-0 text-muted-foreground transition-transform',
    grid: 'color-picker-grid grid grid-cols-4 gap-1.5',
    hexInput: [
      'color-picker-hex-input mt-3 h-9 w-full rounded-md border border-input',
      'bg-transparent px-2.5 py-1',
      'font-mono text-sm uppercase outline-none transition-colors',
      'placeholder:text-muted-foreground placeholder:normal-case',
      'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
      'disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50',
      'dark:bg-input/30 dark:disabled:bg-input/80',
    ],
    popup: [
      'color-picker-popup z-50 w-fit rounded-lg bg-popover p-3 text-popover-foreground',
      'shadow-md outline-hidden ring-1 ring-foreground/10',
      'origin-(--transform-origin)',
      'data-[side=bottom]:slide-in-from-top-2',
      'data-[side=left]:slide-in-from-right-2',
      'data-[side=right]:slide-in-from-left-2',
      'data-[side=top]:slide-in-from-bottom-2',
      'data-open:fade-in-0 data-open:zoom-in-95 duration-100 data-open:animate-in',
      'data-closed:fade-out-0 data-closed:zoom-out-95 data-closed:animate-out',
    ],
    previewSwatch:
      'color-picker-preview-swatch inline-block shrink-0 rounded ring-1 ring-foreground/15',
    // The field-shaped trigger's box: it hosts a floating label (a <label>
    // cannot sit inside the trigger button).
    root: 'color-picker-root relative flex w-full',
    swatch: [
      'color-picker-swatch relative flex size-7 items-center justify-center rounded-md',
      'cursor-pointer ring-1 ring-foreground/10 transition-transform',
      'outline-none',
      'hover:scale-110',
      'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover',
      'data-[selected=true]:ring-2 data-[selected=true]:ring-foreground data-[selected=true]:ring-offset-1 data-[selected=true]:ring-offset-popover',
    ],
    trigger: [
      'color-picker-trigger min-w-0 items-center gap-2 text-left',
      'outline-none transition-colors',
      'focus-visible:ring-3 focus-visible:ring-ring/50',
      'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
      'aria-invalid:ring-3 aria-invalid:ring-destructive/20',
      'dark:aria-invalid:ring-destructive/40',
    ],
    valueText: 'color-picker-value-text truncate font-mono uppercase',
  },
  compoundVariants: [
    {
      class: {
        trigger: 'h-(--field-height-lg) px-(--field-inset-lg)',
      },
      size: 'lg',
      triggerVariant: 'input',
    },
    {
      class: {
        trigger: 'h-(--field-height-md) px-(--field-inset-md)',
      },
      size: 'md',
      triggerVariant: 'input',
    },
    {
      class: {
        trigger: 'h-(--field-height-sm) px-(--field-inset-sm)',
      },
      size: 'sm',
      triggerVariant: 'input',
    },
  ],
  variants: {
    empty: {
      true: {
        valueText: 'text-muted-foreground normal-case',
      },
    },
    onLight: {
      true: {
        checkIcon: 'text-foreground',
      },
    },
    open: {
      true: {
        chevron: 'rotate-180',
      },
    },
    size: {
      lg: {
        previewSwatch: 'size-5',
      },
      md: {
        previewSwatch: 'size-4.5',
      },
      sm: {
        previewSwatch: 'size-4',
      },
    },
    // The value text lines up under a floating label's line; the swatch and
    // the chevron stay centred in the box.
    floating: {
      false: {},
      true: {
        valueText: 'pt-(--field-label-line) leading-(--field-value-line)',
      },
    },
    triggerVariant: {
      bare: {
        trigger: 'inline-flex w-auto cursor-pointer rounded-md',
      },
      input: {
        trigger: [
          'flex w-full rounded-lg border border-input bg-transparent py-1',
          'text-base md:text-sm',
          'focus-visible:border-ring',
          'data-popup-open:border-ring data-popup-open:ring-3 data-popup-open:ring-ring/50',
          'disabled:bg-input/50',
          'aria-invalid:border-destructive',
          'dark:bg-input/30 dark:disabled:bg-input/80',
          'dark:aria-invalid:border-destructive/50',
        ],
      },
    },
  },
})

function getSwatchBackground(color: string): string | undefined {
  return color === TRANSPARENT_VALUE ? TRANSPARENT_PATTERN : undefined
}

function getSwatchColor(color: string): string | undefined {
  return color === TRANSPARENT_VALUE ? undefined : color
}

const ColorPicker = forwardRef<HTMLButtonElement, ColorPickerProps>(
  function ColorPicker(colorPickerProperties, ref) {
    const {
      value,
      defaultValue,
      onChange,
      colors = DEFAULT_COLORS,
      allowCustom = true,
      allowTransparent = false,
      size,
      placeholder,
      disabled,
      invalid,
      name,
      id,
      open,
      defaultOpen,
      onOpenChange,
      side = 'bottom',
      sideOffset = 4,
      align = 'start',
      renderTrigger,
      triggerVariant = renderTrigger ? 'bare' : 'input',
      ariaLabel,
    } = useComponentDefaults('ColorPicker', colorPickerProperties)
    const labels = useTuryMessages()
    // Form.Field's id, description/error ids and error state, unless given.
    // The field-shaped trigger opens with its swatch, so a floating label
    // stays up over it; a trigger the screen renders carries none.
    const control = useFormFieldControl(
      {
        id,
        invalid,
      },
      {
        floating:
          triggerVariant === 'input'
            ? {
                filled: true,
                size: size ?? 'md',
              }
            : undefined,
      },
    )
    const resolvedSize = size ?? 'md'
    // The label starts over the value text, past the swatch.
    const rootStyle = control.labelFloating
      ? floatingLabelStyle(
          oneLineFloating({
            end: `calc(${fieldInset(resolvedSize)} + 1rem + ${TRIGGER_GAP})`,
            size: resolvedSize,
            start: `calc(${fieldInset(resolvedSize)} + ${SWATCH_SIZE[resolvedSize]} + ${TRIGGER_GAP})`,
          }),
        )
      : undefined
    const portalContainer = usePortalContainer()
    const {
      checkIcon,
      chevron,
      grid,
      hexInput,
      popup,
      previewSwatch,
      root,
      swatch,
      trigger,
      valueText,
    } = colorPicker({
      floating: control.labelFloating,
      size,
      triggerVariant,
    })
    const isControlled = value !== undefined
    const [internalValue, setInternalValue] = useState<string | null>(
      defaultValue ?? null,
    )
    const currentValue = isControlled ? (value ?? null) : internalValue

    const isOpenControlled = open !== undefined
    const [internalOpen, setInternalOpen] = useState<boolean>(
      defaultOpen ?? false,
    )
    const isOpen = isOpenControlled ? (open ?? false) : internalOpen

    const [hexDraft, setHexDraft] = useState<string>(currentValue ?? '')

    useEffect(() => {
      if (!isOpen) {
        setHexDraft(currentValue ?? '')
      }
    }, [isOpen, currentValue])

    const commit = useCallback(
      (next: string | null) => {
        if (!isControlled) {
          setInternalValue(next)
        }
        onChange?.(next)
      },
      [isControlled, onChange],
    )

    const handleOpenChange = useCallback(
      (next: boolean) => {
        if (!isOpenControlled) {
          setInternalOpen(next)
        }
        onOpenChange?.(next)
      },
      [isOpenControlled, onOpenChange],
    )

    const handleSwatchClick = useCallback(
      (color: string) => {
        commit(color)
        setHexDraft(color === TRANSPARENT_VALUE ? '' : color)
        handleOpenChange(false)
      },
      [commit, handleOpenChange],
    )

    const handleHexCommit = useCallback(() => {
      const normalized = normalizeHex(hexDraft)
      if (normalized) {
        commit(normalized)
        setHexDraft(normalized === TRANSPARENT_VALUE ? '' : normalized)
      } else {
        setHexDraft(currentValue ?? '')
      }
    }, [hexDraft, commit, currentValue])

    const handleHexKeyDown = useCallback(
      (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          handleHexCommit()
        }
      },
      [handleHexCommit],
    )

    const swatchList = allowTransparent
      ? [...colors, TRANSPARENT_VALUE]
      : [...colors]

    const triggerContent = renderTrigger ? (
      renderTrigger({
        open: isOpen,
        value: currentValue,
      })
    ) : (
      <>
        <span
          aria-hidden="true"
          className={previewSwatch()}
          data-testid="color-picker-trigger-swatch"
          style={{
            background:
              currentValue === null
                ? TRANSPARENT_PATTERN
                : currentValue === TRANSPARENT_VALUE
                  ? TRANSPARENT_PATTERN
                  : currentValue,
          }}
        />
        <span
          className={valueText({
            empty: currentValue === null,
          })}
        >
          {currentValue === null
            ? (placeholder ?? labels.colorPicker.selectColor)
            : currentValue === TRANSPARENT_VALUE
              ? labels.colorPicker.transparent
              : currentValue.toUpperCase()}
        </span>
        <ChevronDown
          className={chevron({
            open: isOpen,
          })}
        />
      </>
    )

    const triggerElement = (
      <PopoverPrimitive.Trigger
        render={
          <button
            aria-describedby={control.describedBy}
            aria-invalid={control.invalid || undefined}
            aria-label={ariaLabel}
            className={trigger()}
            data-testid="color-picker-trigger"
            disabled={disabled}
            id={control.id}
            name={name}
            ref={ref}
            type="button"
            {...axes(colorPicker, {
              size,
              triggerVariant,
            })}
          />
        }
      >
        {triggerContent}
      </PopoverPrimitive.Trigger>
    )

    return (
      <PopoverPrimitive.Root onOpenChange={handleOpenChange} open={isOpen}>
        {triggerVariant === 'input' ? (
          <div
            className={root()}
            data-label-floating={control.labelFloating ? '' : undefined}
            data-testid="color-picker-root"
            style={rootStyle}
          >
            {triggerElement}
            {control.floatingLabel}
          </div>
        ) : (
          triggerElement
        )}
        <PopoverPrimitive.Portal container={portalContainer}>
          <PopoverPrimitive.Positioner
            align={align}
            className="color-picker-positioner isolate z-50"
            side={side}
            sideOffset={sideOffset}
          >
            <PopoverPrimitive.Popup
              className={popup()}
              data-testid="color-picker-popup"
            >
              <div className={grid()} data-testid="color-picker-grid">
                {swatchList.map((color) => {
                  const isSelected = currentValue === color
                  return (
                    <button
                      aria-label={
                        color === TRANSPARENT_VALUE
                          ? labels.colorPicker.transparent
                          : color.toUpperCase()
                      }
                      aria-pressed={isSelected}
                      className={swatch()}
                      data-selected={isSelected}
                      data-testid={`color-picker-swatch-${color}`}
                      key={color}
                      onClick={() => handleSwatchClick(color)}
                      style={{
                        background: getSwatchBackground(color),
                        backgroundColor: getSwatchColor(color),
                      }}
                      type="button"
                    >
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          className={checkIcon({
                            onLight:
                              color === '#ffffff' ||
                              color === TRANSPARENT_VALUE,
                          })}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
              {allowCustom && (
                <input
                  className={hexInput()}
                  data-testid="color-picker-hex-input"
                  inputMode="text"
                  maxLength={7}
                  onBlur={handleHexCommit}
                  onChange={(event) => setHexDraft(event.target.value)}
                  onKeyDown={handleHexKeyDown}
                  placeholder="#RRGGBB"
                  spellCheck={false}
                  type="text"
                  value={hexDraft}
                />
              )}
            </PopoverPrimitive.Popup>
          </PopoverPrimitive.Positioner>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    )
  },
)

export { ColorPicker }
