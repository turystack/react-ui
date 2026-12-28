import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { PasswordInput } from '@/components/password-input'
import { Table } from '@/components/table'
import { TuryProvider } from '@/components/tury-provider'

import {
  ComponentDefaultsProvider,
  mergeComponentDefaults,
} from './component-defaults-provider'
import type { ComponentDefaults } from './component-defaults-provider.types'
import { useComponentDefaults } from './use-component-defaults'

function FieldProbe(properties: { size?: 'sm' | 'md' | 'lg' }) {
  const { size } = useComponentDefaults('Input', properties)

  return <output>{size ?? 'unset'}</output>
}

describe('ComponentDefaultsProvider', () => {
  it('leaves a component as written with no provider above it', () => {
    render(<FieldProbe />)

    expect(screen.getByRole('status')).toHaveTextContent('unset')
  })

  it('fills a prop the component was not given', () => {
    render(
      <ComponentDefaultsProvider
        defaults={{
          Input: {
            size: 'lg',
          },
        }}
      >
        <FieldProbe />
      </ComponentDefaultsProvider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('lg')
  })

  it('lets an explicit prop win over the default', () => {
    render(
      <ComponentDefaultsProvider
        defaults={{
          Input: {
            size: 'lg',
          },
        }}
      >
        <FieldProbe size="sm" />
      </ComponentDefaultsProvider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('sm')
  })

  it('merges a nested provider over the outer one, per prop', () => {
    render(
      <ComponentDefaultsProvider
        defaults={{
          Input: {
            size: 'lg',
            variant: 'ghost',
          },
        }}
      >
        <ComponentDefaultsProvider
          defaults={{
            Input: {
              size: 'sm',
            },
          }}
        >
          <Input ariaLabel="Search" />
        </ComponentDefaultsProvider>
      </ComponentDefaultsProvider>,
    )

    const root = screen.getByTestId('input-root')
    expect(root).toHaveAttribute('data-size', 'sm')
    expect(root).toHaveAttribute('data-variant', 'ghost')
  })

  it('lets a nested provider clear an outer default with undefined', () => {
    render(
      <ComponentDefaultsProvider
        defaults={{
          Input: {
            size: 'lg',
          },
        }}
      >
        <ComponentDefaultsProvider
          defaults={{
            Input: {
              size: undefined,
            },
          }}
        >
          <FieldProbe />
        </ComponentDefaultsProvider>
      </ComponentDefaultsProvider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('unset')
  })

  it('reaches a field built on Input through Input’s defaults', () => {
    render(
      <ComponentDefaultsProvider
        defaults={{
          Input: {
            size: 'lg',
          },
        }}
      >
        <PasswordInput ariaLabel="Password" />
      </ComponentDefaultsProvider>,
    )

    expect(screen.getByTestId('input-root')).toHaveAttribute('data-size', 'lg')
  })

  it('takes the defaults TuryProvider is given', () => {
    render(
      <TuryProvider
        defaults={{
          Button: {
            size: 'lg',
          },
          Table: {
            density: 'compact',
          },
        }}
      >
        <Button>Save</Button>
        <Button size="sm">Cancel</Button>
        <Table
          columns={[
            {
              key: 'name',
              label: 'Name',
            },
          ]}
          itemKey="id"
          items={[
            {
              id: '1',
              name: 'Ana',
            },
          ]}
        />
      </TuryProvider>,
    )

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute(
      'data-size',
      'lg',
    )
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute(
      'data-size',
      'sm',
    )
    expect(document.querySelector('[data-density]')).toHaveAttribute(
      'data-density',
      'compact',
    )
  })
})

describe('mergeComponentDefaults', () => {
  it('keeps the outer object when the inner names nothing', () => {
    const outer: ComponentDefaults = {
      Card: {
        size: 'sm',
      },
    }

    expect(mergeComponentDefaults(outer, undefined)).toBe(outer)
  })

  it('merges per component and per prop', () => {
    expect(
      mergeComponentDefaults(
        {
          FormField: {
            labelFloating: true,
          },
          Select: {
            size: 'lg',
            variant: 'ghost',
          },
        },
        {
          Select: {
            size: 'sm',
          },
        },
      ),
    ).toEqual({
      FormField: {
        labelFloating: true,
      },
      Select: {
        size: 'sm',
        variant: 'ghost',
      },
    })
  })
})
