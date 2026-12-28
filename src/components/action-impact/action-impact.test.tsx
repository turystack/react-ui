import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DataOutcome } from '@turystack/react-hooks'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { TuryProvider } from '@/components/tury-provider'

import { ActionImpact } from './action-impact'
import type { ActionImpactData, ActionImpactProps } from './action-impact.types'

afterEach(cleanup)

beforeAll(() => {
  // The samples scroll inside a scroll area that asks its viewport for
  // running animations, and jsdom ships no Web Animations API.
  if (!Element.prototype.getAnimations) {
    Element.prototype.getAnimations = () => []
  }
})

const retry = vi.fn()

function success(
  data: Partial<ActionImpactData>,
): DataOutcome<ActionImpactData> {
  return {
    data: {
      action: 'delete',
      blocking: [],
      impacted: [],
      notice: null,
      reversible: true,
      ...data,
    },
    refreshing: false,
    retry,
    status: 'success',
  }
}

function sampleOf(length: number) {
  return Array.from(
    {
      length,
    },
    (_, index) => ({
      id: `org_${index}`,
      label: `Organization ${index}`,
    }),
  )
}

function nouns(kind: string, count: number) {
  if (kind === 'organization') {
    return count === 1 ? 'organization' : 'organizations'
  }

  return kind
}

function renderImpact(properties: Partial<ActionImpactProps> = {}) {
  const onConfirm = vi.fn()
  const onClose = vi.fn()

  render(
    <TuryProvider>
      <ActionImpact
        description="Their access ends now."
        impact={success({})}
        kindLabel={nouns}
        onClose={onClose}
        onConfirm={onConfirm}
        open
        title="Delete Ana?"
        {...properties}
      />
    </TuryProvider>,
  )

  return {
    onClose,
    onConfirm,
  }
}

function confirmButton() {
  return screen.getByRole('button', {
    name: 'Confirm',
  })
}

// Inert yet reachable: aria-disabled rather than `disabled`, in the tab
// order, described by the reason it cannot act.
function expectInert(reason: string) {
  const button = confirmButton()
  expect(button).toHaveAttribute('aria-disabled', 'true')
  expect(button).not.toHaveAttribute('disabled')
  expect(button).toHaveAccessibleDescription(reason)
}

function expectReady() {
  const button = confirmButton()
  expect(button).not.toHaveAttribute('aria-disabled')
  expect(button).toBeEnabled()
}

describe('ActionImpact', () => {
  it('asks the question as an alert dialog', () => {
    renderImpact()

    expect(
      screen.getByRole('alertdialog', {
        description: 'Their access ends now.',
        name: 'Delete Ana?',
      }),
    ).toBeInTheDocument()
  })

  it('holds confirm with its reason while the impact is read', async () => {
    const { onConfirm } = renderImpact({
      impact: {
        retry,
        status: 'pending',
      },
    })

    expect(screen.getByTestId('action-impact')).toHaveAttribute(
      'data-state',
      'pending',
    )
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0)
    expectInert('Reading the impact…')

    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('states a failed read, offers a retry and keeps confirm inert', async () => {
    retry.mockClear()
    const { onConfirm } = renderImpact({
      impact: {
        error: new Error('boom'),
        retry,
        status: 'error',
      },
    })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Could not read what this action reaches')
    expectInert('The impact could not be read, so this cannot be confirmed.')

    await userEvent.click(
      within(alert).getByRole('button', {
        name: 'Try again',
      }),
    )
    expect(retry).toHaveBeenCalledTimes(1)

    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('states a denied read with its reason and no retry', () => {
    renderImpact({
      impact: {
        reason: 'Only owners can see what this reaches',
        retry,
        status: 'denied',
      },
    })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Only owners can see what this reaches')
    expect(
      within(alert).queryByRole('button', {
        name: 'Try again',
      }),
    ).toBeNull()
    expectInert('Only owners can see what this reaches')
  })

  it('holds confirm on a record that no longer exists, with its reason and no retry', async () => {
    const { onConfirm } = renderImpact({
      impact: {
        reason: 'This user no longer exists',
        retry,
        status: 'not_found',
      },
    })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('This user no longer exists')
    expect(
      within(alert).queryByRole('button', {
        name: 'Try again',
      }),
    ).toBeNull()
    expectInert('This user no longer exists')
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('reads the notFound label for a missing record with a blank reason', () => {
    renderImpact({
      impact: {
        reason: '',
        retry,
        status: 'not_found',
      },
    })

    expectInert('This no longer exists or is not available to you.')
  })

  it('lists the blockers and holds confirm on the first one', () => {
    renderImpact({
      blockingLabel: (code, count) =>
        code === 'billing.open_invoice'
          ? `${count} open invoice must be settled first`
          : `${count} active contract`,
      impact: success({
        blocking: [
          {
            code: 'billing.open_invoice',
            count: 1,
          },
          {
            code: 'billing.active_contract',
            count: 2,
          },
        ],
      }),
    })

    const blockers = screen.getAllByTestId('action-impact-blocker')
    expect(blockers.map((node) => node.textContent)).toEqual([
      '1 open invoice must be settled first',
      '2 active contract',
    ])
    expectInert('1 open invoice must be settled first')
  })

  it('never shows a raw code for a blocker the product left untranslated', () => {
    renderImpact({
      impact: success({
        blocking: [
          {
            code: 'billing.open_invoice',
            count: 1,
          },
        ],
      }),
    })

    expect(screen.queryByText(/billing\.open_invoice/)).toBeNull()
    expect(screen.getByTestId('action-impact-blocker')).toHaveTextContent(
      'Something prevents this action',
    )
    expectInert('Something prevents this action')
  })

  it('shows the total, twenty sampled records and the remainder', async () => {
    const { onConfirm } = renderImpact({
      impact: success({
        impacted: [
          {
            count: 150,
            kind: 'organization',
            sample: sampleOf(20),
          },
        ],
      }),
    })

    expect(screen.getByTestId('action-impact-kind-count')).toHaveTextContent(
      '150 organizations',
    )
    const list = screen.getByRole('list', {
      name: '150 organizations',
    })
    expect(within(list).getAllByRole('listitem')).toHaveLength(20)
    expect(screen.getByTestId('action-impact-remainder')).toHaveTextContent(
      '+130 more',
    )
    // twenty names scroll inside a fixed height instead of growing the dialog
    expect(screen.getByTestId('action-impact-samples')).toHaveClass('h-28')
    expect(screen.getByTestId('scroll-area')).toBeInTheDocument()

    expectReady()
    await userEvent.click(confirmButton())
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('shows no remainder when the sample is the whole set', () => {
    renderImpact({
      impact: success({
        impacted: [
          {
            count: 3,
            kind: 'organization',
            sample: sampleOf(3),
          },
        ],
      }),
    })

    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.queryByTestId('action-impact-remainder')).toBeNull()
    expect(screen.getByTestId('action-impact-samples')).not.toHaveClass('h-28')
  })

  it('shows only the count when the sample is empty', () => {
    renderImpact({
      impact: success({
        impacted: [
          {
            count: 12,
            kind: 'invite',
            sample: [],
          },
        ],
      }),
    })

    expect(screen.getByTestId('action-impact-kind-count')).toHaveTextContent(
      '12 invite',
    )
    expect(screen.queryByRole('list')).toBeNull()
    expect(screen.queryByTestId('action-impact-remainder')).toBeNull()
    expectReady()
  })

  it('puts the notice in an alert and lets the action through', () => {
    renderImpact({
      impact: success({
        action: 'cancel',
        notice: 'The subscription stops renewing at the end of the period.',
      }),
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The subscription stops renewing at the end of the period.',
    )
    expect(screen.queryByTestId('action-impact-impacted')).toBeNull()
    expectReady()
  })

  it('is a plain confirmation when the read is empty', () => {
    renderImpact({
      impact: {
        retry,
        status: 'empty',
      },
    })

    expect(screen.queryByTestId('action-impact')).toBeNull()
    expectReady()
  })

  it('asks for the irreversibility to be acknowledged before confirming', async () => {
    const { onConfirm } = renderImpact({
      impact: success({
        impacted: [
          {
            count: 2,
            kind: 'organization',
            sample: sampleOf(2),
          },
        ],
        reversible: false,
      }),
    })

    const statement = screen.getByRole('checkbox', {
      name: 'I understand this action cannot be undone.',
    })
    expect(confirmButton()).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(statement)
    expectReady()
    await userEvent.click(confirmButton())
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('keeps an irreversible but blocked action on the blocker alone', () => {
    renderImpact({
      blockingLabel: () => '1 open invoice must be settled first',
      impact: success({
        blocking: [
          {
            code: 'billing.open_invoice',
            count: 1,
          },
        ],
        reversible: false,
      }),
    })

    expect(screen.queryByRole('checkbox')).toBeNull()
    expectInert('1 open invoice must be settled first')
  })

  it('keeps the inert confirm in the tab order', async () => {
    renderImpact({
      impact: {
        retry,
        status: 'pending',
      },
    })

    const button = confirmButton()
    for (let step = 0; step < 4 && document.activeElement !== button; step++) {
      await userEvent.tab()
    }
    expect(button).toHaveFocus()
    expect(
      await screen.findByTestId('disabled-reason-popup'),
    ).toHaveTextContent('Reading the impact…')
  })

  it('renders its own words from the labels provider', () => {
    render(
      <TuryProvider
        messages={{
          actionImpact: {
            pending: 'Lendo o impacto…',
          },
        }}
      >
        <ActionImpact
          description="d"
          impact={{
            retry,
            status: 'pending',
          }}
          open
          title="t"
        />
      </TuryProvider>,
    )

    expectInert('Lendo o impacto…')
  })
})

// Blocked is structural — the outcome's state, its blockers, a refresh — never
// the truthiness of a sentence: an empty string from the product or the API
// must not hand the reader a live confirm.
describe('ActionImpact never offers confirm while anything blocks', () => {
  const invoice = {
    code: 'billing.open_invoice',
    count: 1,
  }

  it('holds confirm on the fallback when the product labels a blocker with an empty string', async () => {
    const { onConfirm } = renderImpact({
      blockingLabel: () => '',
      impact: success({
        blocking: [invoice],
      }),
    })

    expect(screen.getByTestId('action-impact-blocker')).toHaveTextContent(
      'Something prevents this action',
    )
    expectInert('Something prevents this action')
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('treats a whitespace-only blocker label as untranslated', () => {
    renderImpact({
      blockingLabel: () => '   ',
      impact: success({
        blocking: [invoice],
      }),
    })

    expectInert('Something prevents this action')
  })

  it('never switches an irreversible but blocked action to acknowledge, even with an empty label', async () => {
    const { onConfirm } = renderImpact({
      blockingLabel: () => '',
      impact: success({
        blocking: [invoice],
        reversible: false,
      }),
    })

    expect(screen.queryByRole('checkbox')).toBeNull()
    expectInert('Something prevents this action')
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('holds confirm on a denied read whose reason is empty, with the group sentence', async () => {
    const { onConfirm } = renderImpact({
      impact: {
        reason: '',
        retry,
        status: 'denied',
      },
    })

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The impact could not be read, so this cannot be confirmed.',
    )
    expectInert('The impact could not be read, so this cannot be confirmed.')
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('holds confirm while a successful read refreshes: the impact on screen may be stale', async () => {
    const { onConfirm } = renderImpact({
      impact: {
        ...success({}),
        refreshing: true,
      } as DataOutcome<ActionImpactData>,
    })

    expectInert('Reading the impact…')
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('does not acknowledge an irreversible action while its read refreshes', () => {
    renderImpact({
      impact: {
        ...success({
          reversible: false,
        }),
        refreshing: true,
      } as DataOutcome<ActionImpactData>,
    })

    expect(screen.queryByRole('checkbox')).toBeNull()
    expectInert('Reading the impact…')
  })

  it('treats a read of another verb as a failed read', async () => {
    retry.mockClear()
    const { onConfirm } = renderImpact({
      action: 'delete',
      impact: success({
        action: 'archive',
      }),
    })

    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('Could not read what this action reaches')
    expectInert('The impact could not be read, so this cannot be confirmed.')
    await userEvent.click(
      within(alert).getByRole('button', {
        name: 'Try again',
      }),
    )
    expect(retry).toHaveBeenCalledTimes(1)
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('confirms a read of the verb it asked about', async () => {
    const { onConfirm } = renderImpact({
      action: 'delete',
      impact: success({}),
    })

    expectReady()
    await userEvent.click(confirmButton())
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('stays blocked even when the labels in scope blank its own reason', async () => {
    const onConfirm = vi.fn()

    render(
      <TuryProvider
        messages={{
          actionImpact: {
            pending: '',
          },
        }}
      >
        <ActionImpact
          description="d"
          impact={{
            retry,
            status: 'pending',
          }}
          onConfirm={onConfirm}
          open
          title="t"
        />
      </TuryProvider>,
    )

    // no sentence to give, so the button is plainly disabled instead
    expect(confirmButton()).toBeDisabled()
    await userEvent.click(confirmButton(), {
      pointerEventsCheck: 0,
    })
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('renders repeated kinds and blocker codes without colliding keys', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})

    try {
      renderImpact({
        impact: success({
          blocking: [invoice, invoice],
          impacted: [
            {
              count: 2,
              kind: 'organization',
              sample: [],
            },
            {
              count: 3,
              kind: 'organization',
              sample: [],
            },
          ],
        }),
      })

      expect(screen.getAllByTestId('action-impact-blocker')).toHaveLength(2)
      expect(screen.getAllByTestId('action-impact-kind-count')).toHaveLength(2)
      const keyWarnings = errors.mock.calls.filter((call) =>
        String(call[0]).includes('same key'),
      )
      expect(keyWarnings).toEqual([])
    } finally {
      errors.mockRestore()
    }
  })
})
