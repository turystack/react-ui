import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Button } from '@/components/button'
import { Checkbox } from '@/components/checkbox'
import { SegmentedControl } from '@/components/segmented-control'
import { Switch } from '@/components/switch'
import { Tabs } from '@/components/tabs'

import { DisabledReason, TAP_REASON_DURATION } from './tooltip.composed'

const reason = 'Requires the Delete users permission'

function wrapper() {
  return document.querySelector('[data-slot="disabled-reason"]') as HTMLElement
}

function popup() {
  return screen.queryByTestId('disabled-reason-popup')
}

function tap(element: Element, pointerType = 'touch') {
  fireEvent.pointerDown(element, {
    pointerType,
  })
  fireEvent.pointerUp(element, {
    pointerType,
  })
}

afterEach(() => {
  vi.useRealTimers()
})

describe('DisabledReason on a touch screen', () => {
  it('opens the reason on a tap, where there is no hover', async () => {
    render(<Button disabledReason={reason}>Delete</Button>)

    expect(popup()).not.toBeInTheDocument()

    tap(screen.getByRole('button', { name: 'Delete' }))

    expect(
      await screen.findByTestId('disabled-reason-popup'),
    ).toHaveTextContent(reason)
  })

  it('opens it on a pen press too', async () => {
    render(<Button disabledReason={reason}>Delete</Button>)

    tap(wrapper(), 'pen')

    expect(await screen.findByTestId('disabled-reason-popup')).toBeVisible()
  })

  it('opens nothing on a mouse press — hover already did that', () => {
    render(<Button disabledReason={reason}>Delete</Button>)

    tap(wrapper(), 'mouse')

    expect(popup()).not.toBeInTheDocument()
  })

  it('never runs the action the tap landed on', () => {
    const onClick = vi.fn()
    render(
      <Button disabledReason={reason} onClick={onClick}>
        Delete
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Delete' })
    tap(button)
    fireEvent.click(button)

    expect(onClick).not.toHaveBeenCalled()
  })

  it('closes on a tap outside the control', async () => {
    render(
      <>
        <Button disabledReason={reason}>Delete</Button>
        <p>Elsewhere</p>
      </>,
    )

    tap(wrapper())
    await screen.findByTestId('disabled-reason-popup')

    tap(screen.getByText('Elsewhere'))

    await vi.waitFor(() => expect(popup()).not.toBeInTheDocument())
  })

  it('stays open on a second tap on the same control', async () => {
    render(<Button disabledReason={reason}>Delete</Button>)

    tap(wrapper())
    await screen.findByTestId('disabled-reason-popup')
    tap(wrapper())

    expect(popup()).toBeInTheDocument()
  })

  it('closes by itself once the reason had time to be read', async () => {
    vi.useFakeTimers({
      shouldAdvanceTime: true,
    })
    render(<Button disabledReason={reason}>Delete</Button>)

    tap(wrapper())
    await screen.findByTestId('disabled-reason-popup')

    act(() => {
      vi.advanceTimersByTime(TAP_REASON_DURATION + 1000)
    })

    await vi.waitFor(() => expect(popup()).not.toBeInTheDocument())
  })

  it('closes on Escape', async () => {
    render(<Button disabledReason={reason}>Delete</Button>)

    tap(wrapper())
    await screen.findByTestId('disabled-reason-popup')

    fireEvent.keyDown(wrapper(), {
      key: 'Escape',
    })

    await vi.waitFor(() => expect(popup()).not.toBeInTheDocument())
  })

  it('does not pin the reason open with the focus a tap hands the control', async () => {
    vi.useFakeTimers({
      shouldAdvanceTime: true,
    })
    render(<Button disabledReason={reason}>Delete</Button>)

    const button = screen.getByRole('button', { name: 'Delete' })
    tap(button)
    act(() => {
      button.focus()
    })
    await screen.findByTestId('disabled-reason-popup')

    act(() => {
      vi.advanceTimersByTime(TAP_REASON_DURATION + 1000)
    })

    await vi.waitFor(() => expect(popup()).not.toBeInTheDocument())
    expect(button).toHaveFocus()
  })

  it('still opens on keyboard focus after a tap closed it', async () => {
    render(
      <>
        <Button disabledReason={reason}>Delete</Button>
        <p>Elsewhere</p>
      </>,
    )

    tap(wrapper())
    await screen.findByTestId('disabled-reason-popup')
    tap(screen.getByText('Elsewhere'))
    await vi.waitFor(() => expect(popup()).not.toBeInTheDocument())

    await new Promise((resolve) => setTimeout(resolve, 650))
    await userEvent.tab()

    expect(await screen.findByTestId('disabled-reason-popup')).toBeVisible()
  })

  it('adds no tap behaviour when there is no reason', () => {
    render(
      <DisabledReason>
        {(a11y) => (
          <button type="button" {...a11y}>
            Save
          </button>
        )}
      </DisabledReason>,
    )

    tap(screen.getByRole('button', { name: 'Save' }))

    expect(popup()).not.toBeInTheDocument()
  })
})

const controls: [string, () => ReactElement, () => Element][] = [
  [
    'Button',
    () => <Button disabledReason={reason}>Delete</Button>,
    () => screen.getByRole('button', { name: 'Delete' }),
  ],
  [
    'Switch',
    () => <Switch disabledReason={reason} label="Audit log" />,
    () => screen.getByRole('switch'),
  ],
  [
    'Checkbox',
    () => <Checkbox disabledReason={reason} label="Archive" />,
    () => screen.getByRole('checkbox'),
  ],
  [
    'Tabs.Trigger',
    () => (
      <Tabs defaultValue="general">
        <Tabs.List ariaLabel="Settings">
          <Tabs.Trigger value="general">General</Tabs.Trigger>
          <Tabs.Trigger disabledReason={reason} value="billing">
            Billing
          </Tabs.Trigger>
        </Tabs.List>
      </Tabs>
    ),
    () => screen.getByRole('tab', { name: 'Billing' }),
  ],
  [
    'SegmentedControl',
    () => (
      <SegmentedControl
        ariaLabel="View"
        defaultValue="list"
        optionDisabledReason="blocked"
        optionLabel="label"
        optionValue="value"
        options={[
          {
            blocked: undefined,
            label: 'List',
            value: 'list',
          },
          {
            blocked: reason,
            label: 'Board',
            value: 'board',
          },
        ]}
      />
    ),
    () => screen.getByRole('radio', { name: 'Board' }),
  ],
]

describe.each(controls)(
  '%s with a reason, tapped',
  (_name, renderControl, control) => {
    it('shows the reason', async () => {
      render(renderControl())

      tap(control())

      expect(
        await screen.findByTestId('disabled-reason-popup'),
      ).toHaveTextContent(reason)
    })
  },
)
