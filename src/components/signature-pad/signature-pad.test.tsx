import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Form } from '@/components/form'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { SignaturePad } from './signature-pad'
import type { SignaturePadSignature } from './signature-pad.types'

// jsdom has no canvas: a context that records nothing, and a toBlob that
// hands back a PNG-typed Blob, are enough for the contract to be observed.
function fakeContext() {
  return {
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    fillText: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    scale: vi.fn(),
    setTransform: vi.fn(),
    stroke: vi.fn(),
  } as unknown as CanvasRenderingContext2D
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => fakeContext() as never,
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
    (callback: BlobCallback) => {
      callback(
        new Blob(['png'], {
          type: 'image/png',
        }),
      )
    },
  )
})

afterEach(() => {
  vi.restoreAllMocks()
})

function canvas() {
  return screen.getByTestId('signature-pad-canvas')
}

async function drawStroke(
  user: ReturnType<typeof userEvent.setup>,
  points: [number, number][] = [
    [20, 40],
    [60, 70],
    [110, 50],
  ],
) {
  const [first, ...rest] = points
  const target = canvas()
  await user.pointer([
    {
      coords: {
        clientX: first?.[0] ?? 0,
        clientY: first?.[1] ?? 0,
      },
      keys: '[MouseLeft>]',
      target,
    },
    ...rest.map(([clientX, clientY]) => ({
      coords: {
        clientX,
        clientY,
      },
      target,
    })),
    {
      keys: '[/MouseLeft]',
      target,
    },
  ])
}

function lastSignature(onChange: ReturnType<typeof vi.fn>) {
  return onChange.mock.lastCall?.[0] as SignaturePadSignature | null
}

describe('SignaturePad', () => {
  it('is a group named by its label, described by the typed way, empty at first', () => {
    const onChange = vi.fn()
    render(<SignaturePad label="Assinatura do locatário" onChange={onChange} />)

    const group = screen.getByRole('group', {
      name: 'Assinatura do locatário',
    })
    expect(group).toHaveAccessibleDescription(
      'Draw with a mouse, finger or pen, or type your name instead.',
    )
    expect(screen.getByRole('status')).toHaveTextContent('Empty')
    expect(group).not.toHaveAttribute('data-signed')
    expect(canvas().closest('[aria-hidden="true"]')).not.toBeNull()
    // An untouched pad is null; nothing is reported until it changes.
    expect(onChange).not.toHaveBeenCalled()
  })

  it('delivers a PNG and an SVG in dark ink once a stroke ends', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await drawStroke(user)

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    const signature = lastSignature(onChange)
    expect(signature?.png).toBeInstanceOf(Blob)
    expect(signature?.png.type).toBe('image/png')
    expect(signature?.svg).toMatch(
      /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/,
    )
    expect(signature?.svg).toContain('stroke="#18181b"')
    expect(signature?.svg).toContain(' Q')
    expect(screen.getByRole('status')).toHaveTextContent('Signed')
    expect(screen.getByTestId('signature-pad-root')).toHaveAttribute(
      'data-signed',
      '',
    )
  })

  it('draws a dot for a tap', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await drawStroke(user, [[30, 30]])

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    expect(lastSignature(onChange)?.svg).toContain('<circle')
  })

  it('ignores a button other than the primary one', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await user.pointer([
      {
        coords: {
          clientX: 10,
          clientY: 10,
        },
        keys: '[MouseRight>]',
        target: canvas(),
      },
      {
        coords: {
          clientX: 40,
          clientY: 40,
        },
        target: canvas(),
      },
      {
        keys: '[/MouseRight]',
        target: canvas(),
      },
    ])

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Empty')
  })

  it('undoes the last stroke, and reports null once nothing is left', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)
    const undo = screen.getByRole('button', {
      name: 'Undo last stroke',
    })
    expect(undo).toBeDisabled()

    await drawStroke(user)
    await drawStroke(user, [
      [150, 40],
      [180, 80],
    ])
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
    const twoStrokes = lastSignature(onChange)?.svg ?? ''

    await user.click(undo)
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(3))
    const oneStroke = lastSignature(onChange)?.svg ?? ''
    expect(oneStroke.length).toBeLessThan(twoStrokes.length)

    await user.click(undo)
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(undo).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Empty')
  })

  it('clears the pad and reports null', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)
    const clear = screen.getByRole('button', {
      name: 'Clear',
    })
    expect(clear).toBeDisabled()

    await drawStroke(user)
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    await user.click(clear)

    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('status')).toHaveTextContent('Empty')
    expect(clear).toBeDisabled()
  })

  it('keeps the signature in the size it was drawn at when the pad shrinks', async () => {
    const width = vi
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(300)
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(120)
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await drawStroke(user)
    width.mockReturnValue(150)
    await drawStroke(user)

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(2))
    const signature = onChange.mock.lastCall?.[0] as SignaturePadSignature
    expect(signature.svg).toMatch(/viewBox="0 0 300 120"/)
  })

  it('takes a stroke where the browser gives no drawing context', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await drawStroke(user)

    expect(screen.getByRole('button', { name: /undo/i })).toBeEnabled()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('paints the stroke while the pointer is still down', async () => {
    const context = fakeContext()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as never,
    )
    const user = userEvent.setup()
    render(<SignaturePad label="Signature" onChange={vi.fn()} />)
    const target = canvas()

    await user.pointer([
      { coords: { clientX: 20, clientY: 40 }, keys: '[MouseLeft>]', target },
      { coords: { clientX: 60, clientY: 70 }, target },
    ])

    await waitFor(() => expect(context.beginPath).toHaveBeenCalled())
  })

  it('has no clear button when not clearable', () => {
    render(
      <SignaturePad clearable={false} label="Signature" onChange={vi.fn()} />,
    )

    expect(
      screen.queryByRole('button', {
        name: 'Clear',
      }),
    ).not.toBeInTheDocument()
  })

  it('signs by typing the name, reached from the keyboard alone', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await user.tab()
    const typeInstead = screen.getByRole('button', {
      name: 'Type your name',
    })
    expect(typeInstead).toHaveFocus()
    await user.keyboard('{Enter}')

    const field = screen.getByRole('textbox', {
      name: 'Full name',
    })
    expect(field).toHaveFocus()
    await user.keyboard('Ana <Souza>')

    await waitFor(() =>
      expect(lastSignature(onChange)?.svg).toContain(
        'Ana &lt;Souza&gt;</text>',
      ),
    )
    expect(lastSignature(onChange)?.png).toBeInstanceOf(Blob)
    expect(lastSignature(onChange)?.svg).toContain('fill="#18181b"')
    expect(screen.getByRole('status')).toHaveTextContent('Signed')
    expect(screen.getByTestId('signature-pad-root')).toHaveAttribute(
      'data-mode',
      'type',
    )

    // Back to drawing: the pad holds no stroke, so it is empty again.
    await user.click(
      screen.getByRole('button', {
        name: 'Draw instead',
      }),
    )
    expect(onChange).toHaveBeenLastCalledWith(null)
    expect(screen.getByRole('status')).toHaveTextContent('Empty')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('keeps the drawing across a switch to typing and back', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad label="Signature" onChange={onChange} />)

    await drawStroke(user)
    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1))
    const drawn = lastSignature(onChange)?.svg

    await user.click(
      screen.getByRole('button', {
        name: 'Type your name',
      }),
    )
    expect(onChange).toHaveBeenLastCalledWith(null)

    await user.click(
      screen.getByRole('button', {
        name: 'Draw instead',
      }),
    )
    await waitFor(() => expect(lastSignature(onChange)?.svg).toBe(drawn))
  })

  it('is fully blocked when disabled', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<SignaturePad disabled label="Signature" onChange={onChange} />)
    const group = screen.getByRole('group', {
      name: 'Signature',
    })

    expect(group).toHaveAttribute('aria-disabled', 'true')
    expect(group).toHaveAttribute('data-disabled', '')
    expect(group).not.toHaveAttribute('tabindex')
    for (const button of within(group).getAllByRole('button')) {
      expect(button).toBeDisabled()
    }

    await drawStroke(user)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('Empty')
  })

  it('says why it is blocked, as one tab stop described by the reason', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const reason = 'Only the account owner can sign'
    render(
      <>
        <button type="button">before</button>
        <SignaturePad
          disabledReason={reason}
          label="Signature"
          onChange={onChange}
        />
      </>,
    )
    const group = screen.getByRole('group', {
      name: 'Signature',
    })

    expect(group).toHaveAttribute('aria-disabled', 'true')
    expect(group.getAttribute('aria-describedby')?.split(' ')).toHaveLength(2)
    expect(group).toHaveAccessibleDescription(
      `${reason} Draw with a mouse, finger or pen, or type your name instead.`,
    )

    await user.tab()
    await user.tab()
    expect(group).toHaveFocus()
    expect(
      await screen.findByTestId('disabled-reason-popup'),
    ).toHaveTextContent(reason)

    // The buttons are not further stops: the reason is reached once.
    await user.tab()
    expect(document.activeElement).toBe(document.body)

    await drawStroke(user)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('is described and invalidated by the Form.Field around it', () => {
    render(
      <Form.Field
        description="Assine como no documento."
        error="A assinatura é obrigatória."
        label="Assinatura"
      >
        <SignaturePad label="Aceite dos termos" onChange={vi.fn()} />
      </Form.Field>,
    )
    const group = screen.getByRole('group', {
      name: 'Aceite dos termos',
    })

    expect(group).toHaveAttribute('aria-invalid', 'true')
    expect(group).toHaveAccessibleDescription(
      'Draw with a mouse, finger or pen, or type your name instead. Assine como no documento. A assinatura é obrigatória.',
    )
  })

  it('leaves the typed-name field unwired from the Form.Field', async () => {
    const user = userEvent.setup()
    render(
      <Form.Field error="Obrigatória" label="Assinatura">
        <SignaturePad label="Aceite dos termos" onChange={vi.fn()} />
      </Form.Field>,
    )

    await user.click(
      screen.getByRole('button', {
        name: 'Type your name',
      }),
    )
    const field = screen.getByRole('textbox', {
      name: 'Full name',
    })
    expect(field).not.toHaveAttribute('aria-invalid')
    expect(field).not.toHaveAccessibleDescription()
  })

  it('publishes its size, md by default', () => {
    const { rerender } = render(
      <SignaturePad label="Signature" onChange={vi.fn()} />,
    )
    expect(screen.getByTestId('signature-pad-root')).toHaveAttribute(
      'data-size',
      'md',
    )

    rerender(<SignaturePad label="Signature" onChange={vi.fn()} size="sm" />)
    expect(screen.getByTestId('signature-pad-root')).toHaveAttribute(
      'data-size',
      'sm',
    )
  })

  it('speaks the words the TuryMessagesProvider gives it', () => {
    render(
      <TuryMessagesProvider
        messages={{
          common: {
            clear: 'Limpar',
          },
          signaturePad: {
            empty: 'Vazio',
            typeInstead: 'Digitar nome',
            undo: 'Desfazer último traço',
          },
        }}
      >
        <SignaturePad label="Assinatura" onChange={vi.fn()} />
      </TuryMessagesProvider>,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Vazio')
    expect(
      screen.getByRole('button', {
        name: 'Digitar nome',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Desfazer último traço',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', {
        name: 'Limpar',
      }),
    ).toBeInTheDocument()
  })
})
