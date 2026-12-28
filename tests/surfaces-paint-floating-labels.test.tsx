import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { Sidebar } from '../src/components/layout/sidebar/sidebar'
import {
  Card,
  DropdownMenu,
  Form,
  Input,
  Modal,
  Popover,
  Sheet,
} from '../src/index'

/**
 * `--surface` is the colour behind what is painted now: the page's background
 * until a surface (a Card, a Modal, a Sheet, a Popover, a DropdownMenu, the
 * Sidebar) sets it to its own. A floated label rides inside its field, over
 * the field's own background, so it paints none of its own — it never draws a
 * strip of another colour across a field on any surface.
 */
function floatingField() {
  return (
    <Form.Field label="Email" labelFloating>
      <Input defaultValue="ana@work.com" />
    </Form.Field>
  )
}

function surfaceOf(label: HTMLElement): string | undefined {
  let element: HTMLElement | null = label.parentElement
  while (element) {
    const token = [
      ...element.classList,
    ].find((name) => name.startsWith('[--surface:'))
    if (token) {
      return token
    }
    element = element.parentElement
  }
  return undefined
}

async function labelElement() {
  return (await screen.findByText('Email')).closest('label') as HTMLElement
}

describe('floating labels on surfaces', () => {
  it('paints no background behind the floated label', async () => {
    render(floatingField())
    const label = await labelElement()

    expect(label).not.toHaveAttribute('data-resting')
    expect([
      ...label.classList,
    ].some((name) => name.startsWith('bg-'))).toBe(false)
    // On the page itself no surface sets it: the stylesheet's root value
    // (`--background`) applies.
    expect(surfaceOf(label)).toBeUndefined()
  })

  it.each([
    ['Card', (field: ReactNode) => <Card>{field}</Card>, 'card'],
    [
      'Modal',
      (field: ReactNode) => (
        <Modal open>
          <Modal.Body>{field}</Modal.Body>
        </Modal>
      ),
      'popover',
    ],
    [
      'Sheet',
      (field: ReactNode) => (
        <Sheet open>
          <Sheet.Body>{field}</Sheet.Body>
        </Sheet>
      ),
      'popover',
    ],
    [
      'DropdownMenu',
      (field: ReactNode) => (
        <DropdownMenu open>
          <DropdownMenu.Trigger>Open</DropdownMenu.Trigger>
          <DropdownMenu.Content>{field}</DropdownMenu.Content>
        </DropdownMenu>
      ),
      'popover',
    ],
    [
      'Sidebar',
      (field: ReactNode) => (
        <Sidebar.Provider>
          <Sidebar>
            <Sidebar.Content>{field}</Sidebar.Content>
          </Sidebar>
        </Sidebar.Provider>
      ),
      'sidebar',
    ],
  ])('sets the surface inside a %s', async (_name, wrap, token) => {
    render(wrap(floatingField()))

    expect(surfaceOf(await labelElement())).toBe(`[--surface:var(--${token})]`)
  })

  it('sets the surface inside a Popover', async () => {
    render(
      <Popover content={floatingField()}>
        <span>Open</span>
      </Popover>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    expect(surfaceOf(await labelElement())).toBe('[--surface:var(--popover)]')
  })
})
