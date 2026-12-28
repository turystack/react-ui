/**
 * ComponentDefaultsProvider
 *
 * The default props a theme (or a part of a screen) gives the components
 * below it, so a behaviour the theme chooses — a floating label, a field
 * size, a table density — applies to every instance the same way.
 *
 * Behavior:
 * - Per component, typed: `defaults={{ FormField: { labelFloating: true },
 *   Input: { size: 'lg' } }}`. Only the axes a theme can legitimately vary
 *   are listed; a value, a handler or a label is never a default
 * - An explicit prop always wins: a default fills only a prop left undefined
 * - Providers nest: a subtree merges its defaults over the ones above it, per
 *   component and per prop, so a toolbar can make its fields `sm` and keep
 *   the theme's other defaults. A prop set to `undefined` in the inner
 *   provider clears the outer default for that subtree
 * - With no provider above it a component reads no defaults and renders as
 *   written
 * - A component built on another (PasswordInput, DateInput, PhoneInput… on
 *   Input) inherits the defaults of the component it is built on
 * - A Button this package renders inside its own components (a pagination
 *   step, a dialog footer, an empty state's retry) always names its size: it
 *   is part of that component's design, so a `Button` default reaches only
 *   the Buttons a screen writes (enforced by tests/composed-buttons-size)
 * - Look stays in the theme's CSS through tokens: `--field-height-sm|md|lg`
 *   sizes every field's box, and `--surface` (set by Card, Modal, Sheet and
 *   Popover) is what a floated label paints with
 *
 * Implementation:
 * - A context holding the merged defaults; every component listed in
 *   `ComponentDefaults` reads its entry through `useComponentDefaults(name,
 *   props)` as the first line of its body
 * - `TuryProvider` takes the same object as its `defaults` prop — the theme
 *   package builds it as `<theme>/defaults` next to the stylesheet
 * - <TuryProvider defaults={themeDefaults}>…</TuryProvider>
 * - <ComponentDefaultsProvider defaults={{ Input: { size: 'sm' } }}>
 *     <FilterBar>…</FilterBar>
 *   </ComponentDefaultsProvider>
 *
 * Dependencies: none (types only from the components it defaults)
 */

import type { PropsWithChildren } from 'react'

import type { BadgeProps } from '@/components/badge/badge.types'
import type { ButtonProps } from '@/components/button/button.types'
import type { CardProps } from '@/components/card/card.types'
import type { CheckboxProps } from '@/components/checkbox/checkbox.types'
import type { ColorPickerProps } from '@/components/color-picker/color-picker.types'
import type { FormFieldProps, FormProps } from '@/components/form/form.types'
import type { InputProps } from '@/components/input/input.types'
import type { NumberInputProps } from '@/components/number-input/number-input.types'
import type { OTPInputProps } from '@/components/otp-input/otp-input.types'
import type {
  SelectSize,
  SelectVariant,
} from '@/components/select/select.types'
import type { SliderSize } from '@/components/slider/slider.types'
import type { SwitchSize } from '@/components/switch/switch.types'
import type { TableDensity } from '@/components/table/table.types'
import type { TabsProps } from '@/components/tabs/tabs.types'
import type { TextareaProps } from '@/components/textarea/textarea.types'

export type ComponentDefaults = {
  Badge?: Pick<BadgeProps, 'size'> // badge size
  Button?: Pick<ButtonProps, 'size'> // button size; the variant stays the screen's choice
  Card?: Pick<CardProps, 'size'> // card padding and gap
  Checkbox?: Pick<CheckboxProps, 'size'> // checkbox size
  ColorPicker?: Pick<ColorPickerProps, 'size'> // color picker size
  Form?: Pick<FormProps, 'gap'> // space between a form's fields
  FormField?: Pick<FormFieldProps, 'labelFloating'> // label inside the control
  Input?: Pick<InputProps, 'size' | 'variant'> // every field built on Input follows it
  NumberInput?: Pick<NumberInputProps, 'size'> // number field size
  OTPInput?: Pick<OTPInputProps, 'size'> // OTP cell size
  Select?: {
    size?: SelectSize // trigger size
    variant?: SelectVariant // trigger style
  }
  Slider?: {
    size?: SliderSize // track and thumb size
  }
  Switch?: {
    size?: SwitchSize // switch size
  }
  Table?: {
    density?: TableDensity // row spacing
  }
  Tabs?: Pick<TabsProps, 'variant'> // tab list style
  Textarea?: Pick<TextareaProps, 'size'> // textarea size
}

export type ComponentDefaultsName = keyof ComponentDefaults

export type ComponentDefaultsProviderProps = PropsWithChildren<{
  defaults?: ComponentDefaults // merged over the defaults of any provider above
}>
