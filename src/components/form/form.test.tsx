import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Checkbox } from '@/components/checkbox'
import { ColorPicker } from '@/components/color-picker'
import { ComponentDefaultsProvider } from '@/components/component-defaults-provider'
import { CurrencyInput } from '@/components/currency-input'
import { DateInput } from '@/components/date-input'
import { DateRangeInput } from '@/components/date-range-input'
import { DateTimeInput } from '@/components/date-time-input'
import { DocumentInput } from '@/components/document-input'
import { Input } from '@/components/input'
import { MaskInput } from '@/components/mask-input'
import { NumberInput } from '@/components/number-input'
import { OTPInput } from '@/components/otp-input'
import { PasswordInput } from '@/components/password-input'
import { PhoneInput } from '@/components/phone-input'
import { Radio } from '@/components/radio'
import { SegmentedControl } from '@/components/segmented-control'
import { Select } from '@/components/select'
import { Slider } from '@/components/slider'
import { Switch } from '@/components/switch'
import { TagsInput } from '@/components/tags-input'
import { Textarea } from '@/components/textarea'
import { TimeInput } from '@/components/time-input'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'
import { TuryProvider } from '@/components/tury-provider'

import { Form } from './form'

describe('Form', () => {
  it('hands an empty required field to onSubmit with noValidate', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    const { container } = render(
      <Form noValidate onSubmit={onSubmit}>
        <Input ariaLabel="Name" required />
        <button type="submit">Save</button>
      </Form>,
    )

    expect(container.querySelector('form')?.noValidate).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('fires onSubmit when the form is submitted', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <Form onSubmit={onSubmit}>
        <button type="submit">Save</button>
      </Form>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('is submitted by a button outside it that names its id', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <>
        <Form id="checkout" onSubmit={onSubmit}>
          <input aria-label="Coupon" name="coupon" />
        </Form>
        <button form="checkout" type="submit">
          Pay
        </button>
      </>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Pay' }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('renders no id when none is given', () => {
    render(
      <Form>
        <input aria-label="Coupon" name="coupon" />
      </Form>,
    )

    expect(
      screen.getByRole('textbox', { name: 'Coupon' }).closest('form'),
    ).not.toHaveAttribute('id')
  })

  it('stacks its children with the md rhythm by default', () => {
    render(
      <Form>
        <input aria-label="Coupon" />
      </Form>,
    )

    const form = screen.getByRole('textbox').closest('form')
    expect(form).toHaveClass('form', 'flex', 'flex-col', 'gap-4')
  })

  it.each([
    ['none', 'gap-0'],
    ['sm', 'gap-2'],
    ['md', 'gap-4'],
    ['lg', 'gap-6'],
  ] as const)('takes the %s gap', (gap, token) => {
    render(
      <Form gap={gap}>
        <input aria-label="Coupon" />
      </Form>,
    )

    const form = screen.getByRole('textbox').closest('form')
    expect(form).toHaveClass(token)
    for (const other of ['gap-0', 'gap-2', 'gap-4', 'gap-6']) {
      if (other !== token) {
        expect(form).not.toHaveClass(other)
      }
    }
  })

  it('submits without a handler', async () => {
    render(
      <Form>
        <button type="submit">Save</button>
      </Form>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })
})

describe('Form.Field', () => {
  it('names the input it wraps', () => {
    render(
      <Form.Field label="Email" name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByLabelText('Email')).toBe(screen.getByRole('textbox'))
  })

  it('marks the input as required through a rich label', () => {
    render(
      <Form.Field
        label={{
          content: 'Email',
          required: true,
        }}
        name="email"
      >
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByRole('textbox', { name: 'Email*' })).toBeInTheDocument()
  })

  it('lets the rich label point at another input', () => {
    render(
      <Form.Field
        label={{
          content: 'Email',
          htmlFor: 'contact-email',
        }}
        name="email"
      >
        <input id="contact-email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'id',
      'contact-email',
    )
  })

  it('renders the input alone when it has no label', () => {
    render(
      <Form.Field>
        <input aria-label="Email" />
      </Form.Field>,
    )

    expect(screen.getByRole('textbox', { name: 'Email' })).toBeInTheDocument()
  })

  it('shows the helper text', () => {
    render(
      <Form.Field description="Your work email" label="Email" name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByText('Your work email')).toBeInTheDocument()
  })

  it('announces the error as an alert', () => {
    const { rerender } = render(
      <Form.Field label="Email" name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    rerender(
      <Form.Field error="Required field" label="Email" name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('Required field')
  })
})

describe('Form.Field floating label', () => {
  it('paints the label as a floating label only when asked', () => {
    const { rerender } = render(
      <Form.Field label="Email" labelFloating name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByText('Email').closest('label')).toHaveClass(
      'form-floating-label',
      'label-root',
    )

    rerender(
      <Form.Field label="Email" name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByText('Email').closest('label')).not.toHaveClass(
      'form-floating-label',
    )
  })

  it('still names the input it wraps', () => {
    render(
      <Form.Field label="Email" labelFloating name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByLabelText('Email')).toBe(screen.getByRole('textbox'))
  })

  it('reports the field as filled once the user types', async () => {
    render(
      <Form.Field label="Email" labelFloating name="email">
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(document.querySelector('[data-filled]')).toBeNull()

    await userEvent.type(screen.getByRole('textbox'), 'a')

    expect(document.querySelector('[data-filled]')).toContainElement(
      screen.getByRole('textbox'),
    )
  })

  it('reports the field as filled when it starts with a value', () => {
    render(
      <Form.Field label="Email" labelFloating name="email">
        <input defaultValue="me@work.com" id="email" name="email" />
      </Form.Field>,
    )

    expect(document.querySelector('[data-filled]')).toContainElement(
      screen.getByRole('textbox'),
    )
  })

  it('reports the field as empty again once it is cleared', async () => {
    render(
      <Form.Field label="Email" labelFloating name="email">
        <input defaultValue="me@work.com" id="email" name="email" />
      </Form.Field>,
    )

    await userEvent.clear(screen.getByRole('textbox'))

    expect(document.querySelector('[data-filled]')).toBeNull()
  })

  it('carries the helper text and the error while floating', () => {
    render(
      <Form.Field
        description="Your work email"
        error="Required field"
        label="Email"
        labelFloating
        name="email"
      >
        <input id="email" name="email" />
      </Form.Field>,
    )

    expect(screen.getByText('Your work email')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Required field')
  })

  // The label centres on `top-1/2` of its positioned box. Were that box the
  // whole field, helper text would push the resting label below the input.
  it('pins the label to a box holding the control alone', () => {
    render(
      <Form.Field
        description="Your work email"
        error="Required field"
        label="Email"
        labelFloating
        name="email"
      >
        <input id="email" name="email" />
      </Form.Field>,
    )

    const box = screen.getByRole('textbox').parentElement

    expect(box).toHaveClass('form-floating-control', 'relative')
    expect(box).toContainElement(screen.getByText('Email'))
    expect(box).not.toContainElement(screen.getByText('Your work email'))
    expect(box).not.toContainElement(screen.getByRole('alert'))
  })

  it('renders the input alone when a floating field has no label', () => {
    render(
      <Form.Field labelFloating>
        <input aria-label="Email" />
      </Form.Field>,
    )

    expect(screen.getByRole('textbox', { name: 'Email' })).toBeInTheDocument()
  })
})

describe('Form.FieldGroup', () => {
  it('keeps every grouped field reachable', () => {
    render(
      <Form.FieldGroup>
        <Form.Field label="First name" name="first">
          <input id="first" name="first" />
        </Form.Field>
        <Form.Field label="Last name" name="last">
          <input id="last" name="last" />
        </Form.Field>
      </Form.FieldGroup>,
    )

    expect(screen.getByLabelText('First name')).toBeInTheDocument()
    expect(screen.getByLabelText('Last name')).toBeInTheDocument()
  })
})

describe('Form.FieldSet', () => {
  it('names the group with its legend', () => {
    render(
      <Form.FieldSet legend="Address">
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    expect(screen.getByRole('group', { name: 'Address' })).toBeInTheDocument()
  })

  it('groups the fields even without a legend', () => {
    render(
      <Form.FieldSet>
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    expect(screen.getByRole('group')).toContainElement(
      screen.getByRole('textbox'),
    )
  })

  it('explains the legend through a tooltip given as text', async () => {
    render(
      <Form.FieldSet legend="Address" tooltip="Shipping address">
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    await userEvent.hover(screen.getByTestId('tooltip-trigger'))

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Shipping address',
    )
  })

  it('explains the legend through a configured tooltip', async () => {
    render(
      <Form.FieldSet
        legend="Address"
        tooltip={{
          content: 'Shipping address',
          side: 'right',
        }}
      >
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    await userEvent.hover(screen.getByTestId('tooltip-trigger'))

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Shipping address',
    )
  })
})

describe('Form.FieldSet naming a group', () => {
  const plans = [
    {
      label: 'Monthly',
      value: 'monthly',
    },
    {
      label: 'Yearly',
      value: 'yearly',
    },
  ]

  it('names a Radio.Group with its legend', () => {
    render(
      <Form.FieldSet legend="Plan">
        <Radio.Group items={plans} />
      </Form.FieldSet>,
    )

    const group = screen.getByRole('radiogroup', { name: 'Plan' })
    expect(group).toHaveAttribute(
      'aria-labelledby',
      screen.getByText('Plan').id,
    )
  })

  it('names a Checkbox.Group with its legend', () => {
    render(
      <Form.FieldSet legend="Channels">
        <Checkbox.Group items={plans} />
      </Form.FieldSet>,
    )

    const groups = screen.getAllByRole('group', { name: 'Channels' })
    // The fieldset itself and the Checkbox.Group inside it.
    expect(groups.map((group) => group.dataset.testid)).toContain(
      'checkbox-group',
    )
    // The boxes keep their own names.
    expect(
      screen.getByRole('checkbox', { name: 'Monthly' }),
    ).toBeInTheDocument()
  })

  it('lets an explicit ariaLabel win over the legend', () => {
    render(
      <Form.FieldSet legend="Plan">
        <Radio.Group ariaLabel="Billing plan" items={plans} />
      </Form.FieldSet>,
    )

    const group = screen.getByRole('radiogroup', { name: 'Billing plan' })
    expect(group).not.toHaveAttribute('aria-labelledby')
  })

  it('names nothing without a legend', () => {
    render(
      <Form.FieldSet>
        <Radio.Group items={plans} />
      </Form.FieldSet>,
    )

    expect(screen.getByRole('radiogroup')).not.toHaveAttribute(
      'aria-labelledby',
    )
  })

  it('leaves a labelled Form.Field inside it to name its own group', () => {
    render(
      <Form.FieldSet legend="Billing">
        <Form.Field label="Plan">
          <Radio.Group items={plans} />
        </Form.Field>
      </Form.FieldSet>,
    )

    expect(screen.getByRole('radiogroup', { name: 'Plan' })).toBeInTheDocument()
  })

  it('does not prepend the legend to a Switch with its own label', () => {
    render(
      <Form.FieldSet legend="Notifications">
        <Switch label="Email me" />
      </Form.FieldSet>,
    )

    expect(screen.getByRole('switch', { name: 'Email me' })).toBeInTheDocument()
  })
})

describe('Form.FieldSeparator', () => {
  it('splits the form without a label', () => {
    render(<Form.FieldSeparator />)

    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('shows the label it was given', () => {
    render(<Form.FieldSeparator>or</Form.FieldSeparator>)

    expect(screen.getByRole('separator')).toBeInTheDocument()
    expect(screen.getByText('or')).toBeInTheDocument()
  })
})

describe.each(['background', 'card', 'transparent'] as const)(
  'Form.FieldSeparator surface %s',
  (surface) => {
    it('keeps the label readable', () => {
      render(<Form.FieldSeparator surface={surface}>or</Form.FieldSeparator>)

      expect(screen.getByText('or')).toBeInTheDocument()
    })
  },
)

const fruits = [
  {
    id: 'a1',
    name: 'Apple',
  },
  {
    id: 'b2',
    name: 'Banana',
  },
]

const describedBy = (element: HTMLElement) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent)

describe('Form.Field wiring', () => {
  it('names an Input without an id or a name on either side', () => {
    render(
      <Form.Field label="Email">
        <Input />
      </Form.Field>,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input.id).not.toBe('')
    expect(screen.getByText('Email').closest('label')).toHaveAttribute(
      'for',
      input.id,
    )
  })

  it('describes the control with the description and the error, and marks it invalid', () => {
    render(
      <Form.Field description="Your work email" error="Required" label="Email">
        <Input />
      </Form.Field>,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(describedBy(input)).toEqual(['Your work email', 'Required'])
    expect(input).toHaveAccessibleDescription('Your work email Required')
    expect(input).toHaveAttribute('aria-invalid', 'true')
  })

  it('leaves a valid field without a description undescribed and valid', () => {
    render(
      <Form.Field label="Email">
        <Input />
      </Form.Field>,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input).not.toHaveAttribute('aria-describedby')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('follows the error as it comes and goes', () => {
    const { rerender } = render(
      <Form.Field label="Email">
        <Input />
      </Form.Field>,
    )
    rerender(
      <Form.Field error="Required" label="Email">
        <Input />
      </Form.Field>,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Required')

    rerender(
      <Form.Field label="Email">
        <Input />
      </Form.Field>,
    )
    expect(input).not.toHaveAttribute('aria-invalid')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('lets an explicit id, description and invalid state win', () => {
    render(
      <>
        <span id="own-hint">Own hint</span>
        <Form.Field error="Required" label="Email">
          <Input aria-describedby="own-hint" aria-invalid={false} id="email" />
        </Form.Field>
      </>,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input).toHaveAttribute('id', 'email')
    expect(screen.getByText('Email').closest('label')).toHaveAttribute(
      'for',
      'email',
    )
    expect(input).toHaveAccessibleDescription('Own hint')
    expect(input).toHaveAttribute('aria-invalid', 'false')
  })

  it('keeps an explicit id on a control nested deeper in the field', () => {
    render(
      <Form.Field label="Notes">
        <div>
          <Textarea id="notes" />
        </div>
      </Form.Field>,
    )

    expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveAttribute(
      'id',
      'notes',
    )
  })

  it('still labels the legacy id={name} a native input carries', () => {
    render(
      <Form.Field label="Email" name="email">
        <div>
          <input id="email" />
        </div>
      </Form.Field>,
    )

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
      'id',
      'email',
    )
  })

  it('labels the id a native direct child carries', () => {
    render(
      <Form.Field label="Email">
        <input id="contact" />
      </Form.Field>,
    )

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute(
      'id',
      'contact',
    )
  })

  it('never gives two controls in one field the same id', () => {
    render(
      <Form.Field label="Name">
        <Input placeholder="First" />
        <Input placeholder="Last" />
      </Form.Field>,
    )

    const first = screen.getByPlaceholderText('First')
    const last = screen.getByPlaceholderText('Last')
    expect(first.id).not.toBe('')
    expect(last.id).not.toBe('')
    expect(first.id).not.toBe(last.id)
    expect(first).toHaveAccessibleName('Name')
    expect(last).not.toHaveAccessibleName('Name')
  })

  it('gives each field its own id', () => {
    render(
      <>
        <Form.Field label="First">
          <Input />
        </Form.Field>
        <Form.Field label="Second">
          <Input />
        </Form.Field>
      </>,
    )

    const first = screen.getByRole('textbox', { name: 'First' })
    const second = screen.getByRole('textbox', { name: 'Second' })
    expect(first.id).not.toBe(second.id)
  })

  it('wires nothing outside a field', () => {
    render(<Input ariaLabel="Email" />)

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input).not.toHaveAttribute('id')
    expect(input).not.toHaveAttribute('aria-describedby')
  })

  it('wires a floating-label field too', () => {
    render(
      <Form.Field error="Required" label="Email" labelFloating>
        <Input />
      </Form.Field>,
    )

    const input = screen.getByRole('textbox', { name: 'Email' })
    expect(input).toHaveAccessibleDescription('Required')
  })

  it.each([
    ['Textarea', <Textarea key="c" />],
    ['NumberInput', <NumberInput key="c" />],
    ['MaskInput', <MaskInput key="c" mask="000.000.000-00" />],
    ['CurrencyInput', <CurrencyInput key="c" />],
    ['TagsInput', <TagsInput key="c" />],
    ['DateInput', <DateInput key="c" />],
  ])('names, describes and invalidates a %s', (_name, control) => {
    render(
      <Form.Field description="Hint" error="Wrong" label="Value">
        {control}
      </Form.Field>,
    )

    const field = screen.getByRole('textbox', { name: 'Value' })
    expect(field).toHaveAccessibleDescription('Hint Wrong')
    expect(field).toHaveAttribute('aria-invalid', 'true')
  })

  it('names a DateTimeInput, and not the time field inside its popup', async () => {
    render(
      <Form.Field error="Wrong" label="Starts">
        <DateTimeInput />
      </Form.Field>,
    )

    const field = screen.getByRole('textbox', { name: 'Starts' })
    expect(field).toHaveAccessibleDescription('Wrong')

    await userEvent.click(field)

    const time = await screen.findByTestId('time-input-field')
    expect(time).not.toHaveAttribute('aria-labelledby')
    expect(time).not.toHaveAttribute('aria-describedby')
    expect(screen.getAllByRole('textbox', { name: 'Starts' })).toHaveLength(1)
  })

  it('names a CurrencyInput range, and not the bounds inside its popup', async () => {
    render(
      <Form.Field error="Wrong" label="Budget">
        <CurrencyInput mode="range" />
      </Form.Field>,
    )

    const field = screen.getByRole('textbox', { name: 'Budget' })
    await userEvent.click(field)

    const bounds = await screen.findAllByTestId('currency-input-field')
    for (const bound of bounds) {
      expect(bound).not.toHaveAttribute('aria-describedby')
      expect(bound.id).not.toBe(field.id)
    }
    expect(screen.getAllByRole('textbox', { name: 'Budget' })).toHaveLength(1)
  })

  it('names a PasswordInput', () => {
    render(
      <Form.Field error="Wrong" label="Password">
        <PasswordInput />
      </Form.Field>,
    )

    const field = screen.getByLabelText('Password')
    expect(field.tagName).toBe('INPUT')
    expect(field).toHaveAccessibleDescription('Wrong')
  })

  it('names an OTPInput', () => {
    render(
      <Form.Field error="Wrong" label="Code">
        <OTPInput />
      </Form.Field>,
    )

    const field = screen.getByLabelText('Code')
    expect(field.tagName).toBe('INPUT')
    expect(field).toHaveAccessibleDescription('Wrong')
    expect(field).toHaveAttribute('aria-invalid', 'true')
  })

  it.each([
    ['single', { mode: 'single' as const }],
    ['searchable', { mode: 'single' as const, searchable: true }],
    ['multiple', { mode: 'multiple' as const }],
  ])('names a %s Select trigger', (_name, extra) => {
    render(
      <Form.Field description="Pick one" error="Wrong" label="Fruit">
        <Select
          optionLabel="name"
          optionValue="id"
          options={fruits}
          {...extra}
        />
      </Form.Field>,
    )

    const trigger = screen.getByRole('combobox', { name: 'Fruit' })
    expect(trigger).toHaveAccessibleDescription('Pick one Wrong')
    expect(trigger).toHaveAttribute('aria-invalid', 'true')
  })

  it('lets an explicit Select id win', () => {
    render(
      <Form.Field label="Fruit">
        <Select
          id="fruit"
          mode="single"
          optionLabel="name"
          optionValue="id"
          options={fruits}
        />
      </Form.Field>,
    )

    expect(screen.getByRole('combobox', { name: 'Fruit' })).toHaveAttribute(
      'id',
      'fruit',
    )
  })

  it('names a Switch alongside its own label', () => {
    render(
      <Form.Field error="Required" label="Notifications">
        <Switch label="Email me" />
      </Form.Field>,
    )

    const control = screen.getByRole('switch')
    expect(control).toHaveAccessibleName('Notifications Email me')
    expect(control).toHaveAccessibleDescription('Required')
    expect(control).toHaveAttribute('aria-invalid', 'true')
  })

  it('names a Switch with no label of its own through the field id', () => {
    render(
      <Form.Field label="Notifications">
        <Switch />
      </Form.Field>,
    )

    expect(
      screen.getByRole('switch', { name: 'Notifications' }),
    ).toBeInTheDocument()
    // The label points at the id the switch reported, which exists.
    const target = screen
      .getByText('Notifications')
      .closest('label')
      ?.getAttribute('for')
    expect(target).toBeTruthy()
    const labelledControl = document.getElementById(target as string)
    expect(labelledControl).toBeTruthy()
  })

  it('names a ColorPicker trigger', () => {
    render(
      <Form.Field error="Required" label="Brand colour">
        <ColorPicker />
      </Form.Field>,
    )

    const trigger = screen.getByRole('button', { name: /^Brand colour/ })
    expect(trigger).toHaveAttribute('data-testid', 'color-picker-trigger')
    expect(trigger).toHaveAccessibleDescription('Required')
    expect(trigger).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('Form.Field wiring a group', () => {
  it('names a Radio.Group through aria-labelledby, with no dangling for', () => {
    render(
      <Form.Field description="Pick one" error="Required" label="Plan">
        <Radio.Group
          items={[
            {
              label: 'Monthly',
              value: 'monthly',
            },
            {
              label: 'Yearly',
              value: 'yearly',
            },
          ]}
        />
      </Form.Field>,
    )

    const group = screen.getByRole('radiogroup', { name: 'Plan' })
    expect(group).toHaveAccessibleDescription('Pick one Required')
    expect(group).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Plan').closest('label')).not.toHaveAttribute('for')
    // The radios keep their own names; none took the field's.
    expect(screen.getByRole('radio', { name: 'Monthly' })).not.toHaveAttribute(
      'aria-describedby',
    )
  })

  it('names a Checkbox.Group through aria-labelledby, and not its boxes', () => {
    render(
      <Form.Field error="Required" label="Channels">
        <Checkbox.Group
          items={[
            {
              label: 'Email',
              value: 'email',
            },
            {
              label: 'SMS',
              value: 'sms',
            },
          ]}
        />
      </Form.Field>,
    )

    const group = screen.getByRole('group', { name: 'Channels' })
    expect(group).toHaveAccessibleDescription('Required')
    expect(screen.getByText('Channels').closest('label')).not.toHaveAttribute(
      'for',
    )
    const email = screen.getByRole('checkbox', { name: 'Email' })
    expect(email).not.toHaveAttribute('id', expect.stringContaining('control'))
    expect(email).not.toHaveAttribute('aria-describedby')
    // The group's verdict still reaches every box.
    expect(email).toHaveAttribute('aria-invalid', 'true')
  })

  it('lets a group ariaLabel win over the field label', () => {
    render(
      <Form.Field label="Plan">
        <Radio.Group
          ariaLabel="Billing plan"
          items={[
            {
              label: 'Monthly',
              value: 'monthly',
            },
          ]}
        />
      </Form.Field>,
    )

    expect(
      screen.getByRole('radiogroup', { name: 'Billing plan' }),
    ).not.toHaveAttribute('aria-labelledby')
  })

  it('names a Checkbox without a label of its own', () => {
    render(
      <Form.Field error="Required" label="Accept the terms">
        <Checkbox />
      </Form.Field>,
    )

    const box = screen.getByRole('checkbox', { name: 'Accept the terms' })
    expect(box).toHaveAccessibleDescription('Required')
    expect(box).toHaveAttribute('aria-invalid', 'true')
  })

  it('names a SegmentedControl', () => {
    render(
      <Form.Field label="View">
        <SegmentedControl
          optionLabel="name"
          optionValue="id"
          options={fruits}
        />
      </Form.Field>,
    )

    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeInTheDocument()
  })

  it('names a TimeInput group', () => {
    render(
      <Form.Field error="Wrong" label="Starts at">
        <TimeInput />
      </Form.Field>,
    )

    const group = screen.getByRole('group', { name: 'Starts at' })
    expect(group).toHaveAccessibleDescription('Wrong')
  })

  // A range Slider is the group; a single Slider has no group — its thumb is
  // named by the field (covered in slider.test.tsx, the thumb is hidden in jsdom).
  it('names a range Slider group', () => {
    render(
      <Form.Field description="0 to 100" label="Volume">
        <Slider mode="range" orientation="horizontal" />
      </Form.Field>,
    )

    const group = screen.getByRole('group', { name: 'Volume' })
    expect(group).toHaveAccessibleDescription('0 to 100')
  })

  it('draws no group around a single Slider', () => {
    render(
      <Form.Field label="Volume">
        <Slider mode="single" orientation="horizontal" />
      </Form.Field>,
    )

    expect(screen.queryByRole('group')).not.toBeInTheDocument()
  })
})

describe('Form.Field help (tooltip)', () => {
  it('puts a help button beside the label, named by the field', () => {
    render(
      <Form.Field label="Workspace mode" tooltip="Shared or personal">
        <Input />
      </Form.Field>,
    )

    const help = screen.getByRole('button', {
      name: 'More about Workspace mode',
    })
    expect(help).toHaveAttribute('type', 'button')
    // Outside the <label>: pressing it must not reach the control.
    expect(help.closest('label')).toBeNull()
    expect(help.closest('.form-field-label-row')).toContainElement(
      screen.getByText('Workspace mode'),
    )
  })

  it('makes the explanation the accessible description of the control', () => {
    render(
      <Form.Field label="Role" tooltip="A role decides what a member may do">
        <Input />
      </Form.Field>,
    )

    expect(
      screen.getByRole('textbox', { name: 'Role' }),
    ).toHaveAccessibleDescription('A role decides what a member may do')
    expect(
      screen.getByRole('button', { name: 'More about Role' }),
    ).toHaveAccessibleDescription('A role decides what a member may do')
  })

  it('describes the control by description, explanation and error, in order', () => {
    render(
      <Form.Field
        description="Lowercase letters only"
        error="Already taken"
        label="Slug"
        tooltip="Part of every link to the workspace"
      >
        <Input />
      </Form.Field>,
    )

    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'Lowercase letters only Part of every link to the workspace Already taken',
    )
  })

  it('opens the explanation on keyboard focus and closes it on Escape', async () => {
    render(
      <Form.Field label="Role" tooltip="A role decides what a member may do">
        <Input />
      </Form.Field>,
    )

    await userEvent.tab()
    expect(
      screen.getByRole('button', { name: 'More about Role' }),
    ).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'A role decides what a member may do',
    )

    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('tooltip')).toBeNull())
  })

  it('opens the explanation on hover', async () => {
    render(
      <Form.Field label="Role" tooltip="A role decides what a member may do">
        <Input />
      </Form.Field>,
    )

    await userEvent.hover(
      screen.getByRole('button', { name: 'More about Role' }),
    )

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'A role decides what a member may do',
    )
  })

  it('takes the Tooltip config the FieldSet takes', async () => {
    render(
      <Form.Field
        label="Invite"
        tooltip={{
          content: 'An invitation expires in 7 days',
          delayDuration: 0,
          side: 'right',
        }}
      >
        <Input />
      </Form.Field>,
    )

    await userEvent.hover(
      screen.getByRole('button', { name: 'More about Invite' }),
    )

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'An invitation expires in 7 days',
    )
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'An invitation expires in 7 days',
    )
  })

  it('pressing the help button leaves focus on it, not on the control', async () => {
    render(
      <Form.Field label="Role" tooltip="A role decides what a member may do">
        <Input />
      </Form.Field>,
    )

    const help = screen.getByRole('button', { name: 'More about Role' })
    await userEvent.click(help)

    expect(help).toHaveFocus()
    expect(screen.getByRole('textbox')).not.toHaveFocus()
  })

  it('names the help generically when the field has no label', () => {
    render(
      <Form.Field tooltip="Shared or personal">
        <Input ariaLabel="Mode" />
      </Form.Field>,
    )

    expect(
      screen.getByRole('button', { name: 'More information' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'Shared or personal',
    )
  })

  it('names the help in the labels of the provider', () => {
    render(
      <TuryMessagesProvider
        messages={{
          form: {
            help: 'Mais informações',
            helpAbout: (subject) => `Mais sobre ${subject}`,
          },
        }}
      >
        <Form.Field label="Papel" tooltip="O que o membro pode fazer">
          <Input />
        </Form.Field>
      </TuryMessagesProvider>,
    )

    expect(
      screen.getByRole('button', { name: 'Mais sobre Papel' }),
    ).toBeInTheDocument()
  })

  it('writes the tooltip on a hint line under a floating control, with no help button', () => {
    render(
      <Form.Field label="Email" labelFloating tooltip="Where receipts go">
        <Input />
      </Form.Field>,
    )

    const explanation = screen.getByText('Where receipts go')
    const hint = explanation.closest('.form-floating-hint')
    const control = document.querySelector('.form-floating-control')
    expect(hint).not.toBeNull()
    expect(explanation).toBeVisible()
    expect(explanation).toHaveClass('form-floating-hint-text')
    // The control keeps the whole width, and the hint line follows it.
    expect(control?.nextElementSibling).toBe(hint)
    // No tooltip: no help button anywhere in the field.
    expect(
      screen.queryByRole('button', { name: 'More about Email' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'Where receipts go',
    )
  })

  it('writes the description on the hint line, before the tooltip text', () => {
    render(
      <Form.Field
        description="Your work email"
        label="Email"
        labelFloating
        tooltip="Where receipts go"
      >
        <Input />
      </Form.Field>,
    )

    const hint = document.querySelector('.form-floating-hint')
    expect(hint?.children).toHaveLength(2)
    expect(hint?.firstElementChild).toHaveTextContent('Your work email')
    expect(hint?.lastElementChild).toHaveTextContent('Where receipts go')
    expect(hint?.firstElementChild).toHaveClass('form-floating-hint-text')
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'Your work email Where receipts go',
    )
  })

  it('writes the content of a rich tooltip config on the hint line', () => {
    render(
      <Form.Field
        label="Email"
        labelFloating
        tooltip={{ content: 'Where receipts go', side: 'right' }}
      >
        <Input />
      </Form.Field>,
    )

    expect(screen.getByText('Where receipts go')).toHaveClass(
      'form-floating-hint-text',
    )
    expect(
      screen.queryByRole('button', { name: 'More about Email' }),
    ).not.toBeInTheDocument()
  })

  it('stacks the error under the hint line, keeping the explanation', () => {
    render(
      <Form.Field
        description="Your work email"
        error="Required"
        label="Email"
        labelFloating
        tooltip="Where receipts go"
      >
        <Input />
      </Form.Field>,
    )

    const hint = document.querySelector('.form-floating-hint')
    expect(hint?.nextElementSibling).toBe(screen.getByRole('alert'))
    expect(screen.getByText('Where receipts go')).toBeVisible()
  })

  it('has no hint line when a floating field has no help', () => {
    render(
      <Form.Field description="Your work email" label="Email" labelFloating>
        <Input />
      </Form.Field>,
    )

    expect(document.querySelector('.form-floating-hint')).toBeNull()
    expect(screen.getByText('Your work email')).toHaveClass(
      'form-field-description',
    )
  })

  it('keeps the help beside a stacked label', () => {
    render(
      <Form.Field label="Email" labelFloating tooltip="Where receipts go">
        <Input size="sm" />
      </Form.Field>,
    )

    const help = screen.getByRole('button', { name: 'More about Email' })
    expect(help.closest('.form-field-label-row')).toContainElement(
      screen.getByText('Email'),
    )
    expect(document.querySelector('.form-floating-hint')).toBeNull()
  })

  it('adds nothing without a tooltip', () => {
    const { container } = render(
      <Form.Field description="Helper" label="Name">
        <Input />
      </Form.Field>,
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(container.querySelector('.form-field-label-row')).toBeNull()
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription('Helper')
  })
})

describe('Form.FieldSet help (tooltip)', () => {
  it('is the same help button, named by the legend', async () => {
    render(
      <Form.FieldSet legend="Address" tooltip="Where we ship the order">
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    await userEvent.tab()
    expect(
      screen.getByRole('button', { name: 'More about Address' }),
    ).toHaveFocus()
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Where we ship the order',
    )
  })

  it('describes the fieldset by the explanation', () => {
    render(
      <Form.FieldSet legend="Address" tooltip="Where we ship the order">
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    expect(
      screen.getByRole('group', { name: 'Address' }),
    ).toHaveAccessibleDescription('Where we ship the order')
  })

  it('has nowhere to put the help without a legend', () => {
    render(
      <Form.FieldSet tooltip="Where we ship the order">
        <input aria-label="Street" />
      </Form.FieldSet>,
    )

    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.getByRole('group')).not.toHaveAttribute('aria-describedby')
  })
})

/**
 * A theme floats every label through one default (`FormField.labelFloating`
 * in TuryProvider's `defaults`), so every control a Form.Field can hold must
 * answer it the same way: a text-like control carries the label inside it,
 * and anything else keeps the label stacked above.
 */
describe('Form.Field floating label from the provider default', () => {
  const floatingDefaults = {
    FormField: {
      labelFloating: true,
    },
  }

  const kinds = [
    {
      id: 'single',
      name: 'Single',
    },
    {
      id: 'many',
      name: 'Many',
    },
  ]

  function renderThemed(control: React.ReactNode, label = 'Answer') {
    return render(
      <TuryProvider defaults={floatingDefaults}>
        <Form.Field label={label}>{control}</Form.Field>
      </TuryProvider>,
    )
  }

  function labelOf(text = 'Answer') {
    return screen.getByText(text).closest('label') as HTMLLabelElement
  }

  // `rests`: an empty control the label rests inside. `pinned`: a control
  // whose own piece sits where the label would rest, so it stays up.
  it.each([
    ['Input', <Input key="c" />, 'rests'],
    ['Input with a left section', <Input key="c" leftSection="@" />, 'rests'],
    [
      'Select with a left section',
      <Select
        key="c"
        leftSection="@"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={kinds}
      />,
      'rests',
    ],
    [
      'Textarea with a left section',
      <Textarea key="c" leftSection="@" />,
      'rests',
    ],
    [
      'TagsInput with a left section',
      <TagsInput key="c" leftSection="@" />,
      'rests',
    ],
    ['PasswordInput', <PasswordInput key="c" />, 'rests'],
    ['Textarea', <Textarea key="c" />, 'rests'],
    [
      'Select',
      <Select
        key="c"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={kinds}
      />,
      'rests',
    ],
    [
      'searchable Select (combobox)',
      <Select
        key="c"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={kinds}
        searchable
      />,
      'rests',
    ],
    [
      'multiple Select',
      <Select
        key="c"
        mode="multiple"
        optionLabel="name"
        optionValue="id"
        options={kinds}
      />,
      'rests',
    ],
    ['NumberInput', <NumberInput key="c" />, 'pinned'],
    ['CurrencyInput', <CurrencyInput key="c" />, 'pinned'],
    ['CurrencyInput range', <CurrencyInput key="c" mode="range" />, 'pinned'],
    ['DocumentInput cpf', <DocumentInput key="c" variant="cpf" />, 'rests'],
    ['DocumentInput any', <DocumentInput key="c" variant="any" />, 'pinned'],
    ['PhoneInput', <PhoneInput defaultCountry="BR" key="c" />, 'pinned'],
    ['MaskInput', <MaskInput key="c" mask="000.000.000-00" />, 'rests'],
    ['TagsInput', <TagsInput key="c" />, 'rests'],
    ['DateInput', <DateInput key="c" />, 'pinned'],
    ['DateTimeInput', <DateTimeInput key="c" />, 'pinned'],
    ['DateRangeInput', <DateRangeInput key="c" />, 'pinned'],
    ['TimeInput', <TimeInput key="c" />, 'pinned'],
    ['ColorPicker', <ColorPicker key="c" />, 'pinned'],
  ])('floats the label of a %s', (_name, control, expected) => {
    renderThemed(control)

    const label = labelOf()
    const field = label.closest('.form-field')
    expect(field).toHaveAttribute('data-label-floating')
    expect(label).toHaveClass('form-floating-label')
    // Inside the control's own box, which hosts it and says so.
    expect(label.parentElement).toHaveAttribute('data-label-floating')
    expect(label.closest('.form-floating-control')).not.toBeNull()
    if (expected === 'rests') {
      expect(label).toHaveAttribute('data-resting')
    } else {
      expect(label).not.toHaveAttribute('data-resting')
    }
  })

  it.each([
    ['Checkbox', <Checkbox key="c" />],
    [
      'Checkbox.Group',
      <Checkbox.Group
        items={[
          {
            label: 'Monthly',
            value: 'monthly',
          },
        ]}
        key="c"
      />,
    ],
    [
      'Radio.Group',
      <Radio.Group
        items={[
          {
            label: 'Monthly',
            value: 'monthly',
          },
        ]}
        key="c"
      />,
    ],
    ['Switch', <Switch key="c" />],
    ['Slider', <Slider key="c" mode="single" orientation="horizontal" />],
    ['OTPInput', <OTPInput key="c" />],
    [
      'SegmentedControl',
      <SegmentedControl
        key="c"
        optionLabel="name"
        optionValue="id"
        options={kinds}
      />,
    ],
  ])('keeps the label of a %s stacked above it', (_name, control) => {
    renderThemed(control)

    const label = labelOf()
    expect(label.closest('.form-field')).not.toHaveAttribute(
      'data-label-floating',
    )
    expect(label).not.toHaveClass('form-floating-label')
    expect(label).not.toHaveAttribute('data-resting')
    expect(label.closest('.form-floating-control')).toBeNull()
  })

  it('rests a textarea label on its first line', () => {
    renderThemed(<Textarea />)

    expect(labelOf()).toHaveAttribute('data-multiline')
  })

  it('lets an explicit labelFloating={false} win over the default', () => {
    render(
      <TuryProvider defaults={floatingDefaults}>
        <Form.Field label="Answer" labelFloating={false}>
          <Input />
        </Form.Field>
      </TuryProvider>,
    )

    expect(labelOf()).not.toHaveClass('form-floating-label')
  })

  it('lets a nested provider turn it off for a subtree', () => {
    render(
      <TuryProvider defaults={floatingDefaults}>
        <Form.Field label="Outside">
          <Input />
        </Form.Field>
        <ComponentDefaultsProvider
          defaults={{
            FormField: {
              labelFloating: false,
            },
          }}
        >
          <Form.Field label="Toolbar">
            <Input />
          </Form.Field>
        </ComponentDefaultsProvider>
      </TuryProvider>,
    )

    expect(labelOf('Outside')).toHaveClass('form-floating-label')
    expect(labelOf('Toolbar')).not.toHaveClass('form-floating-label')
  })

  it('raises the label on focus and while the field holds text', async () => {
    renderThemed(<Input />)
    const input = screen.getByRole('textbox', {
      name: 'Answer',
    })

    expect(labelOf()).toHaveAttribute('data-resting')

    await userEvent.click(input)
    expect(labelOf()).not.toHaveAttribute('data-resting')

    await userEvent.type(input, 'ana')
    await userEvent.tab()
    expect(labelOf()).not.toHaveAttribute('data-resting')
    expect(labelOf().closest('.form-field')).toHaveAttribute('data-filled')

    await userEvent.clear(input)
    await userEvent.tab()
    expect(labelOf()).toHaveAttribute('data-resting')
  })

  it('follows a controlled value the field never saw typed', () => {
    const { rerender } = render(
      <TuryProvider defaults={floatingDefaults}>
        <Form.Field label="Answer">
          <Input value={null} />
        </Form.Field>
      </TuryProvider>,
    )
    expect(labelOf()).toHaveAttribute('data-resting')

    rerender(
      <TuryProvider defaults={floatingDefaults}>
        <Form.Field label="Answer">
          <Input value="ana@work.com" />
        </Form.Field>
      </TuryProvider>,
    )
    expect(labelOf()).not.toHaveAttribute('data-resting')
  })

  it('stays up once a Select has a choice', async () => {
    renderThemed(
      <Select
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={kinds}
      />,
    )
    expect(labelOf()).toHaveAttribute('data-resting')

    await userEvent.click(screen.getByRole('combobox', { name: 'Answer' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Many' }))
    await userEvent.click(document.body)

    expect(labelOf()).not.toHaveAttribute('data-resting')
  })

  it('stays up once a multiple Select has a choice', () => {
    renderThemed(
      <Select
        defaultValue={['many']}
        mode="multiple"
        optionLabel="name"
        optionValue="id"
        options={kinds}
      />,
    )

    expect(labelOf()).not.toHaveAttribute('data-resting')
  })

  it('stays up once a TagsInput has a tag', () => {
    renderThemed(<TagsInput defaultValue={['urgent']} />)

    expect(labelOf()).not.toHaveAttribute('data-resting')
  })

  it('hides the placeholder while the label stands in for it', async () => {
    renderThemed(<Input placeholder="ana@company.com" />)
    const input = screen.getByRole('textbox', {
      name: 'Answer',
    })

    expect(input).toHaveAttribute('placeholder', '')

    await userEvent.click(input)
    expect(input).toHaveAttribute('placeholder', 'ana@company.com')
  })

  it('hides a Select placeholder while the label rests on it', () => {
    renderThemed(
      <Select
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={kinds}
        placeholder="Pick a kind"
      />,
    )

    expect(screen.queryByText('Pick a kind')).toBeNull()
  })

  it('keeps the placeholder of a control whose piece holds the label up', () => {
    renderThemed(<DocumentInput variant="any" />)

    expect(screen.getByRole('textbox')).toHaveAttribute(
      'placeholder',
      '000.000.000-00',
    )
  })
})

/**
 * The floating label's geometry is the hosting control's: it hands the label
 * CSS lengths built from tokens, so a theme moves both with one token. The
 * pixels are measured in a browser by the showcase's check:floating-geometry;
 * here the state and the wiring are.
 */
describe('Form.Field floating label geometry', () => {
  function floatingField(control: React.ReactNode) {
    return render(
      <Form.Field label="Answer" labelFloating>
        {control}
      </Form.Field>,
    )
  }

  function labelOf() {
    return screen.getByText('Answer').closest('label') as HTMLLabelElement
  }

  function hostOf() {
    return labelOf().parentElement as HTMLElement
  }

  it.each([
    ['Input', <Input key="c" size="sm" />],
    ['Textarea', <Textarea key="c" size="sm" />],
    [
      'Select',
      <Select
        key="c"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={[]}
        size="sm"
      />,
    ],
    ['NumberInput', <NumberInput key="c" size="sm" />],
    ['ColorPicker', <ColorPicker key="c" size="sm" />],
  ])('never floats the label of a sm %s', (_name, control) => {
    floatingField(control)

    expect(labelOf()).not.toHaveClass('form-floating-label')
    expect(labelOf().closest('.form-field')).not.toHaveAttribute(
      'data-label-floating',
    )
    expect(document.querySelector('[data-label-floating]')).toBeNull()
  })

  it('floats md and lg', () => {
    render(
      <>
        <Form.Field label="Medium" labelFloating>
          <Input size="md" />
        </Form.Field>
        <Form.Field label="Large" labelFloating>
          <Input size="lg" />
        </Form.Field>
      </>,
    )

    expect(screen.getByText('Medium').closest('label')).toHaveClass(
      'form-floating-label',
    )
    expect(screen.getByText('Large').closest('label')).toHaveClass(
      'form-floating-label',
    )
  })

  it('hands the label the size tokens of the box', () => {
    floatingField(<Input size="lg" />)

    const host = hostOf()
    expect(host).toHaveClass('input-root')
    expect(host.style.getPropertyValue('--floating-label-start')).toBe(
      'calc(1px + var(--field-inset-lg))',
    )
    expect(host.style.getPropertyValue('--floating-label-top')).toContain(
      'var(--field-height-lg)',
    )
    expect(host.style.getPropertyValue('--floating-label-resting-top')).toBe(
      'calc((var(--field-height-lg) - var(--field-value-line)) / 2 - 0px)',
    )
  })

  it('starts the label after a left section and stops it before a right one', () => {
    floatingField(
      <Input
        leftSection="@"
        leftSectionWidth={40}
        rightSection="!"
        rightSectionWidth={44}
      />,
    )

    const host = hostOf()
    expect(host.style.getPropertyValue('--floating-label-start')).toBe(
      'calc(1px + 40px)',
    )
    expect(host.style.getPropertyValue('--floating-label-end')).toBe(
      'calc(1px + 44px)',
    )
  })

  it('reserves a Select left section, as an Input does', () => {
    floatingField(
      <Select
        leftSection="@"
        mode="single"
        optionLabel="name"
        optionValue="id"
        options={[]}
      />,
    )

    expect(hostOf()).toHaveClass('select-root')
    expect(hostOf().style.getPropertyValue('--floating-label-start')).toBe(
      'calc(1px + 36px)',
    )
    expect(screen.getByRole('combobox')).toHaveStyle({
      paddingLeft: '36px',
    })
  })

  it('places a TagsInput label inside its own border', () => {
    floatingField(<TagsInput leftSection="#" />)

    const host = hostOf()
    expect(host).toHaveClass('tags-input-root')
    expect(host.style.getPropertyValue('--floating-label-start')).toBe('36px')
    expect(host.style.getPropertyValue('--floating-label-top')).toContain(
      '- 1px',
    )
    expect(host).toHaveStyle({
      paddingLeft: '36px',
    })
  })

  it('lays the value out under the label line', () => {
    floatingField(<Input />)

    expect(screen.getByRole('textbox')).toHaveClass(
      'pt-(--field-label-line)',
      'pb-0',
    )
  })

  it('centres a textarea label and its first line in the shortest box', () => {
    floatingField(<Textarea />)

    const host = hostOf()
    const padding =
      '((4rem - 2px - var(--field-label-line) - var(--field-value-line)) / 2)'
    expect(host).toHaveClass('textarea-root')
    expect(host.style.getPropertyValue('--floating-label-top')).toBe(
      `calc(1px + ${padding})`,
    )
    expect(host.style.getPropertyValue('--floating-label-resting-top')).toBe(
      `calc(1px + ${padding} + (var(--field-label-line) + 0px) / 2)`,
    )
  })

  it('centres the label of a NumberInput over its value', () => {
    floatingField(<NumberInput />)

    const host = hostOf()
    expect(host).toHaveClass('number-input-field-box')
    expect(host.style.getPropertyValue('--floating-label-justify')).toBe(
      'center',
    )
  })

  it('hosts the label beside a piece, not under it', () => {
    floatingField(<PhoneInput defaultCountry="BR" />)

    // The Input root after the country button hosts it.
    expect(hostOf()).toHaveClass('input-root')
    expect(hostOf()).not.toContainElement(
      screen.getByRole('button', { name: 'Country code' }),
    )
  })

  it('paints the label once when a field holds two controls', () => {
    render(
      <Form.Field label="Answer" labelFloating>
        <Input />
        <Input />
      </Form.Field>,
    )

    expect(screen.getAllByText('Answer')).toHaveLength(1)
    expect(
      document.querySelectorAll('[data-label-floating].input-root'),
    ).toHaveLength(1)
  })

  it('drops the published state when the field stops floating', () => {
    const { rerender } = floatingField(<Input />)
    expect(hostOf()).toHaveAttribute('data-label-floating')

    rerender(
      <Form.Field label="Answer">
        <Input />
      </Form.Field>,
    )

    expect(document.querySelector('[data-label-floating]')).toBeNull()
    expect(screen.getByRole('textbox')).not.toHaveClass(
      'pt-(--field-label-line)',
    )
  })
})
