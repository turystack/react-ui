import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { DataTransferFilter } from '@/components/data-transfer/data-transfer.types'

import { DataTransferFilterField } from './data-transfer-export.filters'

function mount(type: DataTransferFilter['type'], value: unknown = undefined) {
  const onChange = vi.fn()
  const view = render(
    <DataTransferFilterField
      filter={{
        key: 'field',
        label: 'Field',
        options: [
          {
            label: 'Paid',
            value: 'paid',
          },
          {
            label: 'Shipped',
            value: 'shipped',
          },
        ],
        placeholder: 'Any',
        type,
      }}
      onChange={onChange}
      value={value}
    />,
  )

  return { ...view, onChange }
}

async function pick(option: string) {
  await userEvent.click(screen.getByRole('combobox'))
  await userEvent.click(await screen.findByRole('option', { name: option }))
}

describe('DataTransferFilterField', () => {
  it.each(['text', 'number', 'money', 'date', 'dateRange'] as const)(
    'a %s filter with no value shows its placeholder',
    (type) => {
      mount(type)

      expect(screen.getByPlaceholderText('Any')).toHaveValue('')
    },
  )

  it.each(['select', 'multiSelect', 'boolean'] as const)(
    'a %s filter with no value shows its placeholder',
    (type) => {
      mount(type)

      expect(screen.getByRole('combobox')).toHaveTextContent('Any')
    },
  )

  it('text delivers what is typed', async () => {
    const { onChange } = mount('text')

    await userEvent.type(screen.getByRole('textbox'), 'A')

    expect(onChange).toHaveBeenLastCalledWith('A')
  })

  it('number delivers a number', async () => {
    const { onChange } = mount('number', 41)

    expect(screen.getByRole('textbox')).toHaveValue('41')
    await userEvent.click(screen.getByRole('button', { name: 'Increase' }))

    expect(onChange).toHaveBeenLastCalledWith(42)
  })

  it('money delivers integer cents', async () => {
    const { onChange } = mount('money')

    await userEvent.type(screen.getByRole('textbox'), '7')

    expect(onChange).toHaveBeenLastCalledWith(700)
  })

  it('date shows its day and delivers the one picked', async () => {
    const { onChange } = mount('date', new Date(2026, 0, 15))

    expect(screen.getByRole('textbox')).toHaveValue('01/15/2026')
    await userEvent.click(screen.getByRole('textbox'))
    await userEvent.click(
      screen.getByRole('button', { name: 'Tuesday, January 20th, 2026' }),
    )

    expect(onChange).toHaveBeenCalledWith(new Date(2026, 0, 20))
  })

  it('dateRange shows both of its ends', () => {
    mount('dateRange', {
      from: new Date(2026, 0, 10),
      to: new Date(2026, 0, 20),
    })

    expect(screen.getByRole('textbox')).toHaveValue('01/10/2026 ~ 01/20/2026')
  })

  it('select shows the label of its value and delivers the value picked', async () => {
    const { onChange } = mount('select', 'paid')

    expect(screen.getByRole('combobox')).toHaveTextContent('Paid')
    await pick('Shipped')

    expect(onChange).toHaveBeenCalledWith('shipped')
  })

  it('multiSelect delivers every value, the ones already there included', async () => {
    const { onChange } = mount('multiSelect', ['paid'])

    await userEvent.click(screen.getByTestId('select-trigger'))
    await userEvent.click(
      await screen.findByRole('option', { name: 'Shipped' }),
    )

    expect(onChange).toHaveBeenLastCalledWith(['paid', 'shipped'])
  })

  it.each([
    [true, 'Yes', 'No', false],
    [false, 'No', 'Yes', true],
  ])(
    'boolean shows %s as "%s" and delivers a boolean, not its text',
    async (value, shown, other, delivered) => {
      const { onChange } = mount('boolean', value)

      expect(screen.getByRole('combobox')).toHaveTextContent(shown)
      await pick(other)

      expect(onChange).toHaveBeenCalledWith(delivered)
    },
  )

  it.each(['select', 'multiSelect'] as const)(
    'a %s filter that declares no options offers none',
    async (type) => {
      render(
        <DataTransferFilterField
          filter={{ key: 'field', label: 'Field', type }}
          onChange={vi.fn()}
          value={null}
        />,
      )
      await userEvent.click(screen.getByRole('combobox'))

      expect(screen.queryByRole('option')).not.toBeInTheDocument()
    },
  )
})
