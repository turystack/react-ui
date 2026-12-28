import { render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'

import {
  CurrencyInput,
  DateInput,
  DateRangeInput,
  DateTimeInput,
  DocumentInput,
  Input,
  MaskInput,
  NumberInput,
  OTPInput,
  PasswordInput,
  PhoneInput,
  Select,
  TagsInput,
  Textarea,
  TimeInput,
} from '../src/index'

/**
 * Every field of the package takes a `placeholder`, and the placeholder
 * reaches what the reader sees: a field with no example of its format leaves
 * the reader guessing. A new input joins this list, or the law has a hole.
 */
const fields: [string, ReactElement][] = [
  ['Input', <Input key="input" placeholder="ana@company.com" />],
  [
    'PasswordInput',
    <PasswordInput key="password" placeholder="ana@company.com" />,
  ],
  ['NumberInput', <NumberInput key="number" placeholder="ana@company.com" />],
  ['Textarea', <Textarea key="textarea" placeholder="ana@company.com" />],
  ['DateInput', <DateInput key="date" placeholder="ana@company.com" />],
  [
    'DateRangeInput',
    <DateRangeInput key="date-range" placeholder="ana@company.com" />,
  ],
  [
    'DateTimeInput',
    <DateTimeInput key="date-time" placeholder="ana@company.com" />,
  ],
  ['PhoneInput', <PhoneInput key="phone" placeholder="ana@company.com" />],
  [
    'MaskInput',
    <MaskInput key="mask" mask="999.999" placeholder="ana@company.com" />,
  ],
  [
    'CurrencyInput',
    <CurrencyInput key="currency" placeholder="ana@company.com" />,
  ],
  [
    'CurrencyInput (range)',
    <CurrencyInput
      key="currency-range"
      mode="range"
      placeholder="ana@company.com"
    />,
  ],
  [
    'DocumentInput',
    <DocumentInput
      key="document"
      placeholder="ana@company.com"
      variant="cpf"
    />,
  ],
  ['TagsInput', <TagsInput key="tags" placeholder="ana@company.com" />],
]

describe('every input takes a placeholder', () => {
  it.each(fields)('%s renders the placeholder it was given', (_, field) => {
    const { container } = render(field)

    expect(
      container.querySelector('[placeholder="ana@company.com"]'),
    ).not.toBeNull()
  })

  it('Select shows its placeholder while nothing is selected', () => {
    render(
      <Select
        mode="single"
        optionLabel="label"
        options={[
          {
            label: 'Owner',
            value: 'owner',
          },
        ]}
        optionValue="value"
        placeholder="Pick a role"
      />,
    )

    expect(screen.getByText('Pick a role')).toBeInTheDocument()
  })

  it('OTPInput shows one placeholder character in each empty cell', () => {
    render(<OTPInput pattern={[3]} placeholder="123" />)

    expect(
      screen.getAllByTestId('otp-input-slot').map((slot) => slot.textContent),
    ).toEqual(['1', '2', '3'])
    // The real input is transparent under the cells: it carries the hint
    // as aria-placeholder, which is what a screen reader reads.
    expect(screen.getByRole('textbox')).toHaveAttribute(
      'aria-placeholder',
      '123',
    )
  })

  it('TimeInput splits an example time across its segments', () => {
    render(<TimeInput placeholder="09:30:00" withSeconds />)

    expect(
      screen
        .getAllByRole('spinbutton')
        .map((segment) => segment.getAttribute('placeholder')),
    ).toEqual(['09', '30', '00'])
  })

  it('TimeInput keeps -- in a segment the example does not reach', () => {
    render(<TimeInput placeholder="09" />)

    expect(
      screen
        .getAllByRole('spinbutton')
        .map((segment) => segment.getAttribute('placeholder')),
    ).toEqual(['09', '--'])
  })

  it('TimeInput shows -- in every segment with no placeholder', () => {
    render(<TimeInput />)

    expect(
      screen
        .getAllByRole('spinbutton')
        .map((segment) => segment.getAttribute('placeholder')),
    ).toEqual(['--', '--'])
  })
})
