import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Switch } from './switch'

describe('Switch', () => {
  it('takes its accessible name from a string label', () => {
    render(<Switch label="Dark mode" />)

    expect(
      screen.getByRole('switch', { name: 'Dark mode' }),
    ).toBeInTheDocument()
  })

  it('takes its accessible name from a label object', () => {
    render(<Switch label={{ content: 'Dark mode' }} />)

    expect(
      screen.getByRole('switch', { name: 'Dark mode' }),
    ).toBeInTheDocument()
  })

  it('marks a required label', () => {
    render(<Switch label={{ content: 'Dark mode', required: true }} />)

    expect(
      screen.getByRole('switch', { name: 'Dark mode*' }),
    ).toBeInTheDocument()
  })

  it('marks an optional label', () => {
    render(<Switch label={{ content: 'Dark mode', optional: true }} />)

    expect(
      screen.getByRole('switch', { name: 'Dark mode(optional)' }),
    ).toBeInTheDocument()
  })

  it('keeps the label reachable when it carries a tooltip', () => {
    render(
      <Switch label={{ content: 'Dark mode', tooltip: 'Saves your eyes' }} />,
    )

    expect(
      screen.getByRole('switch', { name: 'Dark mode' }),
    ).toBeInTheDocument()
  })

  it('dims a label marked disabled without blocking the switch', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        label={{ content: 'Dark mode', disabled: true, htmlFor: 'dark' }}
        onCheckedChange={onCheckedChange}
      />,
    )

    const control = screen.getByRole('switch', { name: 'Dark mode' })
    expect(control).not.toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(control)
    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('keeps the description out of the name and offers it as the description', () => {
    render(<Switch description="Less light" label="Dark mode" />)

    const control = screen.getByRole('switch', { name: 'Dark mode' })
    expect(control).toHaveAccessibleDescription('Less light')
    expect(screen.getByText('Less light')).toBeInTheDocument()
  })

  it('renders a description with no label at all', () => {
    render(<Switch description="Less light" />)

    expect(screen.getByRole('switch')).toBeInTheDocument()
    expect(screen.getByText('Less light')).toBeInTheDocument()
  })

  it('renders a bare switch with neither label nor description', () => {
    render(<Switch />)

    expect(screen.getByRole('switch')).not.toBeChecked()
  })

  it('flips on its own and delivers each new state when uncontrolled', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        defaultChecked
        label="Dark mode"
        onCheckedChange={onCheckedChange}
      />,
    )

    const control = screen.getByRole('switch', { name: 'Dark mode' })
    expect(control).toBeChecked()

    await userEvent.click(control)
    // The headless switch hands the callback an event-details object after the
    // checked value, so the assert has to name both to reach the value.
    expect(onCheckedChange).toHaveBeenLastCalledWith(false)
    expect(control).not.toBeChecked()

    await userEvent.click(control)
    expect(onCheckedChange).toHaveBeenLastCalledWith(true)
    expect(control).toBeChecked()
  })

  it('keeps the state it was given and still asks for the change', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        checked={false}
        label="Dark mode"
        onCheckedChange={onCheckedChange}
      />,
    )

    const control = screen.getByRole('switch', { name: 'Dark mode' })
    await userEvent.click(control)

    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(control).not.toBeChecked()
  })

  it('toggles from a click on the label text', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        description="Less light"
        label="Dark mode"
        onCheckedChange={onCheckedChange}
      />,
    )

    await userEvent.click(screen.getByText('Dark mode'))

    expect(onCheckedChange).toHaveBeenCalledWith(true)
    expect(screen.getByRole('switch', { name: 'Dark mode' })).toBeChecked()
  })

  it('leaves the description out of the toggle', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        bordered
        description="Less light"
        label="Dark mode"
        onCheckedChange={onCheckedChange}
      />,
    )

    await userEvent.click(screen.getByText('Less light'))

    expect(onCheckedChange).not.toHaveBeenCalled()
    expect(screen.getByRole('switch', { name: 'Dark mode' })).not.toBeChecked()
  })

  it('leaves the bordered row itself out of the toggle', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        bordered
        description="Less light"
        label="Dark mode"
        onCheckedChange={onCheckedChange}
      />,
    )

    await userEvent.click(screen.getByTestId('switch-wrapper'))

    expect(onCheckedChange).not.toHaveBeenCalled()
    expect(screen.getByRole('switch', { name: 'Dark mode' })).not.toBeChecked()
  })

  it('nests no label inside another', () => {
    render(<Switch description="Less light" label="Dark mode" />)

    for (const element of document.querySelectorAll('label')) {
      expect(element.querySelector('label')).toBeNull()
    }
  })

  it('paints its label as a switch part, keeping the Label slot', () => {
    render(<Switch label={{ content: 'Dark mode', required: true }} />)

    const label = screen.getByText('Dark mode').closest('label')
    expect(label).toHaveClass('switch-label', 'label-root')
    expect(label?.textContent).toContain('*')
  })

  it('blocks the toggle when disabled', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch disabled label="Dark mode" onCheckedChange={onCheckedChange} />,
    )

    const control = screen.getByRole('switch', { name: 'Dark mode' })
    expect(control).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(control)
    expect(onCheckedChange).not.toHaveBeenCalled()
    expect(control).not.toBeChecked()
  })

  it('stays reachable inside the bordered wrapper', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        bordered
        label="Dark mode"
        onCheckedChange={onCheckedChange}
        value="on"
      />,
    )

    await userEvent.click(screen.getByRole('switch', { name: 'Dark mode' }))

    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })

  it('toggles without an onCheckedChange attached', async () => {
    render(<Switch label="Dark mode" />)

    await userEvent.click(screen.getByRole('switch', { name: 'Dark mode' }))

    expect(screen.getByRole('switch', { name: 'Dark mode' })).toBeChecked()
  })
})

describe.each(['sm', 'md', 'lg'] as const)('Switch size %s', (size) => {
  it('stays a reachable switch', async () => {
    const onCheckedChange = vi.fn()
    render(
      <Switch
        label="Dark mode"
        onCheckedChange={onCheckedChange}
        size={size}
      />,
    )

    await userEvent.click(screen.getByRole('switch', { name: 'Dark mode' }))

    expect(onCheckedChange).toHaveBeenCalledWith(true)
  })
})

describe('Switch axes', () => {
  it('publishes its default size for a theme to select', () => {
    render(<Switch label="Dark mode" />)

    expect(screen.getByTestId('switch-root')).toHaveAttribute('data-size', 'md')
  })

  it('publishes the size it was given', () => {
    render(<Switch label="Dark mode" size="lg" />)

    expect(screen.getByTestId('switch-root')).toHaveAttribute('data-size', 'lg')
  })
})

describe('Switch disabledReason', () => {
  const reason = 'Required by your plan'

  it('renders no wrapper and no description without a reason', () => {
    render(<Switch label="Audit log" />)

    expect(screen.getByRole('switch')).not.toHaveAttribute('aria-describedby')
    expect(
      document.querySelector('[data-slot="disabled-reason"]'),
    ).not.toBeInTheDocument()
  })

  it('is blocked but stays in the tab order, and nothing flips it', async () => {
    const onCheckedChange = vi.fn()

    render(
      <>
        <button type="button">before</button>
        <Switch
          defaultChecked
          disabledReason={reason}
          label="Audit log"
          onCheckedChange={onCheckedChange}
        />
      </>,
    )
    const control = screen.getByRole('switch', { name: 'Audit log' })

    expect(control).toHaveAttribute('aria-disabled', 'true')
    expect(control).toHaveAttribute('data-blocked')
    expect(control).not.toHaveAttribute('data-disabled')

    await userEvent.tab()
    await userEvent.tab()
    expect(control).toHaveFocus()

    // Checked after every attempt: an even number of flips would look like
    // none at the end.
    await userEvent.keyboard(' ')
    expect(control).toBeChecked()
    await userEvent.keyboard('{Enter}')
    expect(control).toBeChecked()
    await userEvent.click(control, { pointerEventsCheck: 0 })
    expect(control).toBeChecked()
    await userEvent.click(screen.getByText('Audit log'), {
      pointerEventsCheck: 0,
    })
    expect(control).toBeChecked()

    expect(onCheckedChange).not.toHaveBeenCalled()
  })

  it('wins over disabled, so the switch stays focusable', async () => {
    render(<Switch disabled disabledReason={reason} label="Audit log" />)
    const control = screen.getByRole('switch', { name: 'Audit log' })

    await userEvent.tab()
    expect(control).toHaveFocus()
    expect(control).toHaveAttribute('aria-disabled', 'true')
  })

  it('is described by the reason, then its description, and shows it on focus', async () => {
    render(
      <Switch
        description="Keeps every change"
        disabledReason={reason}
        label="Audit log"
      />,
    )
    const control = screen.getByRole('switch', { name: 'Audit log' })

    expect(control).toHaveAccessibleDescription(`${reason} Keeps every change`)

    await userEvent.tab()
    expect(
      await screen.findByTestId('disabled-reason-popup'),
    ).toHaveTextContent(reason)
  })

  it('is described by the reason alone without a description', () => {
    render(<Switch disabledReason={reason} label="Audit log" />)

    expect(screen.getByRole('switch')).toHaveAccessibleDescription(reason)
  })

  it('keeps an uncontrolled state when the reason comes and goes', async () => {
    const { rerender } = render(<Switch label="Audit log" />)
    const control = screen.getByRole('switch', { name: 'Audit log' })

    await userEvent.click(control)
    expect(control).toBeChecked()

    rerender(<Switch disabledReason={reason} label="Audit log" />)
    expect(screen.getByRole('switch', { name: 'Audit log' })).toBeChecked()

    rerender(<Switch label="Audit log" />)
    expect(screen.getByRole('switch', { name: 'Audit log' })).toBeChecked()
  })
})
