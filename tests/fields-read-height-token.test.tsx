import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'

import {
  ColorPicker,
  CurrencyInput,
  DateInput,
  DateRangeInput,
  DateTimeInput,
  DocumentInput,
  Input,
  MaskInput,
  NumberInput,
  PasswordInput,
  PhoneInput,
  Select,
  TagsInput,
  TimeInput,
} from '../src/index'

/**
 * A field's height is a token per size (`--field-height-sm|md|lg` in the
 * stylesheet), and every box a field paints reads it, so a theme changes one
 * token instead of listing slots. A field that hardcodes `h-10` (or a piece of
 * it that does) would stay behind when the theme grows its fields. A new
 * field joins this list.
 */
const options = [
  {
    id: 'a',
    name: 'Apple',
  },
]

type Size = 'sm' | 'md' | 'lg'

const fields: [string, (size: Size) => ReactElement][] = [
  ['Input', (size) => <Input ariaLabel="x" size={size} />],
  ['PasswordInput', (size) => <PasswordInput ariaLabel="x" size={size} />],
  ['MaskInput', (size) => <MaskInput ariaLabel="x" mask="000" size={size} />],
  ['DateInput', (size) => <DateInput ariaLabel="x" size={size} />],
  ['DateTimeInput', (size) => <DateTimeInput ariaLabel="x" size={size} />],
  ['DateRangeInput', (size) => <DateRangeInput ariaLabel="x" size={size} />],
  ['TimeInput', (size) => <TimeInput ariaLabel="x" size={size} />],
  ['TagsInput', (size) => <TagsInput ariaLabel="x" size={size} />],
  ['NumberInput', (size) => <NumberInput ariaLabel="x" size={size} />],
  ['CurrencyInput', (size) => <CurrencyInput ariaLabel="x" size={size} />],
  [
    'CurrencyInput any',
    (size) => <CurrencyInput ariaLabel="x" size={size} variant="any" />,
  ],
  [
    'CurrencyInput range',
    (size) => <CurrencyInput ariaLabel="x" mode="range" size={size} />,
  ],
  [
    'DocumentInput any',
    (size) => <DocumentInput ariaLabel="x" size={size} variant="any" />,
  ],
  [
    'PhoneInput',
    (size) => <PhoneInput ariaLabel="x" defaultCountry="BR" size={size} />,
  ],
  [
    'Select',
    (size) => (
      <Select
        ariaLabel="x"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={options}
        size={size}
      />
    ),
  ],
  [
    'Select multiple',
    (size) => (
      <Select
        ariaLabel="x"
        mode="multiple"
        optionLabel="name"
        optionValue="id"
        options={options}
        size={size}
      />
    ),
  ],
  ['ColorPicker', (size) => <ColorPicker ariaLabel="x" size={size} />],
]

const HARDCODED = /^(min-)?h-(9|10|11)$/u

function classTokens(container: HTMLElement): string[] {
  return [
    ...container.querySelectorAll<HTMLElement>('[class]'),
  ].flatMap((element) => [
    ...element.classList,
  ])
}

describe('field heights', () => {
  it.each(
    fields.flatMap(([name, field]) =>
      (['sm', 'md', 'lg'] as const).map(
        (size) => [`${name} ${size}`, field, size] as const,
      ),
    ),
  )('%s reads the field-height token', (_name, field, size) => {
    const { container } = render(field(size))
    const tokens = classTokens(container)

    expect(tokens.filter((token) => HARDCODED.test(token))).toEqual([])
    expect(
      tokens.some(
        (token) =>
          token === `h-(--field-height-${size})` ||
          token === `min-h-(--field-height-${size})`,
      ),
    ).toBe(true)
  })
})
