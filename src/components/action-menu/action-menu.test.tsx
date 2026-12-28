import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useRef } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { ActionMenu } from './action-menu'
import type { ActionMenuItem } from './action-menu.types'

function actions(overrides: Partial<Record<string, () => void>> = {}) {
  return [
    {
      id: 'edit',
      label: 'Edit',
      onSelect: overrides.edit ?? vi.fn(),
    },
    {
      id: 'duplicate',
      label: 'Duplicate',
      onSelect: overrides.duplicate ?? vi.fn(),
    },
    {
      divided: true,
      id: 'delete',
      label: 'Delete',
      onSelect: overrides.delete ?? vi.fn(),
      variant: 'destructive',
    },
  ] satisfies ActionMenuItem[]
}

const kebab = (name = 'More actions') => screen.getByRole('button', { name })

describe('ActionMenu dropdown', () => {
  it('renders nothing without actions', () => {
    const { container } = render(<ActionMenu actions={[]} />)

    expect(container).toBeEmptyDOMElement()
  })

  it('is a kebab named by the label that lists every action', async () => {
    render(<ActionMenu actions={actions()} />)

    expect(screen.getByTestId('action-menu')).toHaveAttribute(
      'data-as',
      'dropdown',
    )

    await userEvent.click(kebab())

    const items = await screen.findAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual([
      'Edit',
      'Duplicate',
      'Delete',
    ])
    expect(screen.getAllByRole('separator')).toHaveLength(1)
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveAttribute(
      'data-variant',
      'destructive',
    )
  })

  it('heads the open menu with the Options label, naming its items', async () => {
    const { unmount } = render(<ActionMenu actions={actions()} />)

    await userEvent.click(kebab())

    const group = await screen.findByRole('group', { name: 'Options' })
    expect(group).toContainElement(
      screen.getByRole('menuitem', { name: 'Edit' }),
    )
    unmount()

    render(
      <TuryMessagesProvider messages={{ actionMenu: { label: 'Opções' } }}>
        <ActionMenu actions={actions()} />
      </TuryMessagesProvider>,
    )
    await userEvent.click(kebab())

    expect(
      await screen.findByRole('group', { name: 'Opções' }),
    ).toBeInTheDocument()
  })

  it('takes its name from ariaLabel or the labels', () => {
    const { rerender } = render(
      <ActionMenu actions={actions()} ariaLabel="Actions for order 12" />,
    )

    expect(kebab('Actions for order 12')).toBeInTheDocument()

    rerender(
      <TuryMessagesProvider messages={{ actionMenu: { more: 'Mais ações' } }}>
        <ActionMenu actions={actions()} />
      </TuryMessagesProvider>,
    )

    expect(kebab('Mais ações')).toBeInTheDocument()
  })

  it('drops a divider above the first item', async () => {
    render(
      <ActionMenu
        actions={[
          { divided: true, id: 'only', label: 'Archive', onSelect: vi.fn() },
        ]}
      />,
    )

    await userEvent.click(kebab())
    await screen.findByRole('menuitem', { name: 'Archive' })

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
  })

  it('sizes the menu to its longest label, from 12rem up to 20rem', async () => {
    render(<ActionMenu actions={actions()} />)

    await userEvent.click(kebab())

    const menu = await screen.findByTestId('action-menu-menu')
    expect(menu).toHaveClass('action-menu-menu', 'min-w-48', 'max-w-80')
    expect(screen.getByRole('menu')).toHaveStyle({
      width: 'max-content',
    })
  })

  it('runs onSelect once the menu has closed', async () => {
    const duplicate = vi.fn()
    render(<ActionMenu actions={actions({ duplicate })} />)

    await userEvent.click(kebab())
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Duplicate' }),
    )

    await waitFor(() => expect(duplicate).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('leaves focus where the action put it', async () => {
    function WithField() {
      const field = useRef<HTMLInputElement>(null)

      return (
        <>
          <input aria-label="Name" ref={field} />
          <ActionMenu
            actions={actions({
              edit: () => field.current?.focus(),
            })}
          />
        </>
      )
    }

    render(<WithField />)

    await userEvent.click(kebab())
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    const field = screen.getByRole('textbox', { name: 'Name' })
    await waitFor(() => expect(field).toHaveFocus())
    // Still there once every queued focus move has run.
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(field).toHaveFocus()
  })

  it('blocks an action with a reason and never runs it', async () => {
    const remove = vi.fn()
    render(
      <ActionMenu
        actions={[
          {
            disabledReason: 'Only owners can delete',
            id: 'delete',
            label: 'Delete',
            onSelect: remove,
          },
        ]}
      />,
    )

    await userEvent.click(kebab())
    const item = await screen.findByRole('menuitem', { name: 'Delete' })

    expect(item).toHaveAttribute('aria-disabled', 'true')
    expect(item).toHaveAccessibleDescription('Only owners can delete')

    await userEvent.click(item)
    expect(remove).not.toHaveBeenCalled()
  })
})

describe('ActionMenu buttons', () => {
  it('shows the first two as buttons and folds the rest', async () => {
    const edit = vi.fn()
    render(<ActionMenu actions={actions({ edit })} as="buttons" />)

    expect(screen.getByTestId('action-menu')).toHaveAttribute(
      'data-as',
      'buttons',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(edit).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Duplicate' })).toBeVisible()

    await userEvent.click(kebab())
    expect(
      (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
    ).toEqual(['Delete'])
  })

  it('has no kebab when every action fits', () => {
    render(<ActionMenu actions={actions()} as="buttons" max={3} />)

    expect(screen.getAllByRole('button')).toHaveLength(3)
    expect(
      screen.queryByRole('button', { name: 'More actions' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toHaveAttribute(
      'data-variant',
      'destructive',
    )
    expect(screen.getByRole('button', { name: 'Edit' })).toHaveAttribute(
      'data-variant',
      'outline',
    )
  })

  it('blocks a button action with a reason', async () => {
    const edit = vi.fn()
    render(
      <ActionMenu
        actions={[
          {
            disabledReason: 'Locked by billing',
            id: 'edit',
            label: 'Edit',
            onSelect: edit,
          },
        ]}
        as="buttons"
      />,
    )

    const button = screen.getByRole('button', { name: 'Edit' })
    expect(button).toHaveAccessibleDescription('Locked by billing')

    await userEvent.click(button)
    expect(edit).not.toHaveBeenCalled()
  })
})
