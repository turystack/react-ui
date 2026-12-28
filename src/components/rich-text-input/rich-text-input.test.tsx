import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { Form } from '@/components/form'
import { TuryMessagesProvider } from '@/components/tury-messages-provider'

import { RichTextInput } from './rich-text-input'
import type {
  RichTextInputHandle,
  RichTextInputProps,
} from './rich-text-input.types'

// The first import compiles the engine, which takes longer than a query waits.
beforeAll(async () => {
  await import('./rich-text-input.editor')
}, 60_000)

async function mount(props: RichTextInputProps = {}) {
  const onChange = vi.fn()
  const view = render(
    <RichTextInput ariaLabel="Policy" onChange={onChange} {...props} />,
  )
  const field = await screen.findByRole('textbox')

  return { ...view, field, onChange, user: userEvent.setup() }
}

/** Selects text of the field, as a person does with the mouse or the keys. */
async function select(field: HTMLElement, from: string, to = from) {
  const texts: Text[] = []
  const walker = document.createTreeWalker(field, NodeFilter.SHOW_TEXT)

  while (walker.nextNode()) {
    texts.push(walker.currentNode as Text)
  }

  const start = texts.find((text) => text.data.includes(from)) as Text
  const end = texts.find((text) => text.data.includes(to)) as Text

  await act(async () => {
    field.focus()
    document
      .getSelection()
      ?.setBaseAndExtent(
        start,
        start.data.indexOf(from),
        end,
        end.data.indexOf(to) + to.length,
      )
    document.dispatchEvent(new Event('selectionchange'))
  })
}

/** Puts the cursor after a piece of the text. */
async function placeAfter(field: HTMLElement, text: string) {
  await select(field, text)
  await act(async () => {
    document.getSelection()?.collapseToEnd()
    document.dispatchEvent(new Event('selectionchange'))
  })
}

/**
 * What the clipboard holds. jsdom has no DataTransfer and the stand-in of
 * user-event answers a text for the HTML too; the engine reads only this.
 */
function copied(data: { html?: string; text: string }): DataTransfer {
  return {
    files: [],
    getData: (type: string) =>
      type === 'text/html'
        ? (data.html ?? '')
        : type === 'text/plain'
          ? data.text
          : '',
    items: [],
    types: data.html ? ['text/html', 'text/plain'] : ['text/plain'],
  } as unknown as DataTransfer
}

describe('RichTextInput: the value', () => {
  it('shows a Markdown text formatted, and delivers nothing for opening it', async () => {
    const { field, onChange } = await mount({
      defaultValue:
        '# Exchanges\n\nUp to **30 days**\nafter that, no\n\n1. Call',
    })

    expect(
      within(field).getByRole('heading', { name: 'Exchanges' }),
    ).toBeInTheDocument()
    expect(within(field).getByText('30 days').tagName).toBe('STRONG')
    expect(within(field).getByRole('listitem')).toHaveTextContent('Call')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('delivers the Markdown of what is written', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'One' })

    await placeAfter(field, 'One')
    await user.paste(copied({ text: ' more' }))

    expect(onChange).toHaveBeenLastCalledWith('One more')
  })

  it('delivers null when it is emptied', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'One' })

    await select(field, 'One')
    await user.keyboard('{Delete}')

    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('gives back the very text it opened when every change is undone', async () => {
    // Not how the editor would write it: "*" for a bullet, no blank lines.
    const original = 'Rules:\n* one\n* two\n## End ##'
    const { field, onChange, user } = await mount({ defaultValue: original })

    await placeAfter(field, 'one')
    await user.paste(copied({ text: '!' }))
    expect(onChange).toHaveBeenLastCalledWith(
      'Rules:\n\n- one!\n- two\n\n## End',
    )

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(onChange).toHaveBeenLastCalledWith(original)

    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(onChange).toHaveBeenLastCalledWith(
      'Rules:\n\n- one!\n- two\n\n## End',
    )
  })

  it('follows a value given from outside without delivering it back', async () => {
    const { field, onChange, rerender } = await mount({ value: 'One' })

    rerender(
      <RichTextInput ariaLabel="Policy" onChange={onChange} value="**Two**" />,
    )

    await waitFor(() => expect(field).toHaveTextContent('Two'))
    expect(within(field).getByText('Two').tagName).toBe('STRONG')
    // The other text is gone, not one step behind this one.
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(onChange).not.toHaveBeenCalled()

    rerender(
      <RichTextInput ariaLabel="Policy" onChange={onChange} value={null} />,
    )
    await waitFor(() => expect(field).toHaveTextContent(''))
  })

  it('keeps the cursor where it is while the screen holds the value', async () => {
    function Screen() {
      const [value, setValue] = useState<string | null>('One  two')

      return (
        <>
          <RichTextInput ariaLabel="Policy" onChange={setValue} value={value} />
          <output>{value}</output>
        </>
      )
    }
    render(<Screen />)
    const user = userEvent.setup()
    const field = await screen.findByRole('textbox')

    await placeAfter(field, 'One')
    await user.paste(copied({ text: 'A' }))
    await user.paste(copied({ text: 'B' }))

    expect(screen.getByRole('status')).toHaveTextContent('OneAB two')
  })

  it('submits the Markdown with a native form', async () => {
    const { container } = await mount({
      defaultValue: '**One**',
      name: 'policy',
    })

    expect(container.querySelector('input[name="policy"]')).toHaveValue(
      '**One**',
    )
  })
})

describe('RichTextInput: formatting', () => {
  it.each([
    ['Bold', '**two**'],
    ['Italic', '*two*'],
  ])(
    '%s marks the selection, says so, and takes it back',
    async (name, marked) => {
      const { field, onChange, user } = await mount({
        defaultValue: 'one two three',
      })
      const button = screen.getByRole('button', { name })

      await select(field, 'two')
      expect(button).toHaveAttribute('aria-pressed', 'false')
      await user.click(button)

      expect(onChange).toHaveBeenLastCalledWith(`one ${marked} three`)
      expect(button).toHaveAttribute('aria-pressed', 'true')

      await user.click(button)
      expect(onChange).toHaveBeenLastCalledWith('one two three')
    },
  )

  it.each([
    ['Bulleted list', 'one\n\n- two\n- three\n\nfour'],
    ['Numbered list', 'one\n\n1. two\n2. three\n\nfour'],
  ])(
    '%s takes each selected line, also inside one paragraph',
    async (name, written) => {
      const { field, onChange, user } = await mount({
        defaultValue: 'one\ntwo\nthree\nfour',
      })

      await select(field, 'two', 'three')
      await user.click(screen.getByRole('button', { name }))

      expect(onChange).toHaveBeenLastCalledWith(written)
    },
  )

  it('makes a title of the line the cursor is in, and of no other', async () => {
    const { field, onChange, user } = await mount({
      defaultValue: 'Terms\nThey are these',
    })

    await placeAfter(field, 'Terms')
    await user.click(
      screen.getByRole('button', { name: 'Text style: Normal text' }),
    )
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Heading 2' }),
    )

    expect(onChange).toHaveBeenLastCalledWith('## Terms\n\nThey are these')
    expect(
      screen.getByRole('button', { name: 'Text style: Heading 2' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  })

  it('sets a quote apart and draws a divider', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'one' })

    await placeAfter(field, 'one')
    await user.click(screen.getByRole('button', { name: 'Quote' }))
    expect(onChange).toHaveBeenLastCalledWith('> one')
    await user.click(screen.getByRole('button', { name: 'Quote' }))
    await user.click(screen.getByRole('button', { name: 'Divider' }))
    expect(onChange).toHaveBeenLastCalledWith('one\n\n---')
  })

  it.each([
    ['{Control>}b{/Control}', '**two**'],
    ['{Control>}i{/Control}', '*two*'],
    ['{Control>}{Alt>}1{/Alt}{/Control}', '# two'],
    ['{Control>}{Shift>}[Digit8]{/Shift}{/Control}', '- two'],
    ['{Control>}{Shift>}[Digit7]{/Shift}{/Control}', '1. two'],
  ])('answers %s', async (keys, written) => {
    const { field, onChange, user } = await mount({ defaultValue: 'two' })

    await select(field, 'two')
    await user.keyboard(keys)

    expect(onChange).toHaveBeenLastCalledWith(written)
  })
})

describe('RichTextInput: links', () => {
  it('links the selection to an address, completed', async () => {
    const { field, onChange, user } = await mount({
      defaultValue: 'read the guide',
    })

    await select(field, 'guide')
    await user.click(screen.getByRole('button', { name: 'Link' }))
    await user.type(
      await screen.findByLabelText('Link address'),
      'shop.com/guide',
    )
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(onChange).toHaveBeenLastCalledWith(
      'read the [guide](https://shop.com/guide)',
    )
  })

  it('refuses an address no link may open, and says why', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'guide' })

    await select(field, 'guide')
    await user.keyboard('{Control>}k{/Control}')
    await user.type(
      await screen.findByLabelText('Link address'),
      'javascript:alert(1){Enter}',
    )

    expect(
      screen.getByText('Enter a web address, an email or a phone number'),
    ).toBeInTheDocument()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not send the form it lives in when Enter applies the link', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <Form onSubmit={onSubmit}>
        <RichTextInput ariaLabel="Policy" defaultValue="guide" />
      </Form>,
    )
    const user = userEvent.setup()

    await select(await screen.findByRole('textbox'), 'guide')
    await user.click(screen.getByRole('button', { name: 'Link' }))
    await user.type(
      await screen.findByLabelText('Link address'),
      'shop.com{Enter}',
    )

    expect(await screen.findByText('guide')).toHaveAttribute(
      'href',
      'https://shop.com',
    )
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('takes a link off and keeps its text', async () => {
    const { field, onChange, user } = await mount({
      defaultValue: 'the [guide](https://shop.com) here',
    })

    await placeAfter(field, 'gui')
    await user.click(screen.getByRole('button', { name: 'Link' }))
    expect(await screen.findByLabelText('Link address')).toHaveValue(
      'https://shop.com',
    )
    await user.click(screen.getByRole('button', { name: 'Remove link' }))

    expect(onChange).toHaveBeenLastCalledWith('the guide here')
  })
})

describe('RichTextInput: pasting', () => {
  it('keeps the formatting it knows, and runs nothing', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'x' })

    await select(field, 'x')
    await user.paste(
      copied({
        html: '<h1 style="color:red">Terms</h1><p onclick="alert(1)">Up to <b>30</b> <u>days</u><script>alert(1)</script><img src=x onerror=alert(1)></p><ul><li>one</li></ul><h5>End</h5><p><a class="fixed" href="https://a.b">good</a> <a href="javascript:alert(1)">bad</a> <a href="/orders">inside</a></p>',
        text: 'plain',
      }),
    )

    expect(onChange).toHaveBeenLastCalledWith(
      '# Terms\n\nUp to **30** days\n\n- one\n\n### End\n\n[good](https://a.b) bad inside',
    )
    expect(field.querySelector('script, img, [onclick], .fixed')).toBeNull()
    expect(within(field).getAllByRole('link')).toHaveLength(1)
  })

  it('reads plain text as Markdown', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'x' })

    await select(field, 'x')
    await user.paste(copied({ text: '## Terms\n1. one\n2. two' }))

    expect(onChange).toHaveBeenLastCalledWith('## Terms\n\n1. one\n2. two')
  })
})

describe('RichTextInput: states', () => {
  it('is named, described and marked invalid by its field', async () => {
    render(
      <Form.Field
        description="Shown at checkout"
        error="Write it"
        label="Policy"
      >
        <RichTextInput required />
      </Form.Field>,
    )

    const field = await screen.findByRole('textbox', { name: 'Policy' })
    expect(field).toHaveAccessibleDescription('Shown at checkout Write it')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAttribute('aria-required', 'true')
    expect(field).toHaveAttribute('aria-multiline', 'true')
  })

  it('keeps its label above the toolbar when the theme floats labels', async () => {
    render(
      <Form.Field label="Policy" labelFloating>
        <RichTextInput />
      </Form.Field>,
    )

    await screen.findByRole('textbox', { name: 'Policy' })
    expect(document.querySelector('[data-label-floating]')).toBeNull()
  })

  it('shows the hint while it is empty, and says it', async () => {
    const { field, rerender } = await mount({ placeholder: 'Start here' })

    expect(field).toHaveAttribute('aria-placeholder', 'Start here')
    expect(
      field.querySelector('[data-placeholder="Start here"]'),
    ).not.toBeNull()

    rerender(<RichTextInput ariaLabel="Policy" placeholder="Or here" />)
    await waitFor(() =>
      expect(
        field.querySelector('[data-placeholder="Or here"]'),
      ).not.toBeNull(),
    )
  })

  it('cannot be written in while disabled, toolbar included', async () => {
    const { field, onChange, user } = await mount({
      defaultValue: 'one',
      disabled: true,
    })

    expect(field).toHaveAttribute('contenteditable', 'false')
    expect(field).toHaveAttribute('aria-disabled', 'true')
    const bold = screen.getByRole('button', { name: 'Bold' })
    expect(bold).toHaveAttribute('aria-disabled', 'true')
    await user.click(bold)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('stops and starts taking text as it is blocked and freed', async () => {
    const { field, rerender } = await mount({ defaultValue: 'one' })

    rerender(<RichTextInput ariaLabel="Policy" defaultValue="one" disabled />)
    await waitFor(() =>
      expect(field).toHaveAttribute('contenteditable', 'false'),
    )
    rerender(<RichTextInput ariaLabel="Policy" defaultValue="one" />)
    await waitFor(() =>
      expect(field).toHaveAttribute('contenteditable', 'true'),
    )
  })

  it('can be read and not written while read-only, with no toolbar', async () => {
    const { field } = await mount({ defaultValue: 'one', readOnly: true })

    expect(field).toHaveAttribute('contenteditable', 'false')
    expect(field).toHaveAttribute('aria-readonly', 'true')
    expect(field).toHaveAttribute('tabindex', '0')
    expect(screen.queryByRole('toolbar')).toBeNull()
  })

  it('has nothing to undo in a text just opened', async () => {
    await mount({ defaultValue: 'one' })

    expect(screen.getByRole('button', { name: 'Undo' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
  })

  it('takes the focus a form gives to its first error', async () => {
    const ref = createRef<RichTextInputHandle>()
    const { field } = await mount({ ref })

    act(() => ref.current?.focus())
    await waitFor(() => expect(field).toHaveFocus())
  })

  it('does nothing when a form focuses a field that left the screen', async () => {
    const ref = createRef<RichTextInputHandle>()
    const { unmount } = await mount({ ref })
    const kept = ref.current as RichTextInputHandle

    unmount()

    expect(() => kept.focus()).not.toThrow()
  })

  it('starts with the cursor in the text when asked to', async () => {
    const { field } = await mount({ autoFocus: true, defaultValue: 'one' })

    await waitFor(() => expect(field).toHaveFocus())
  })

  it('says when the focus enters and leaves it, and not when it moves inside', async () => {
    const onBlur = vi.fn()
    const onFocus = vi.fn()
    const { field, user } = await mount({
      defaultValue: 'one',
      onBlur,
      onFocus,
    })

    act(() => field.focus())
    expect(onFocus).toHaveBeenCalledTimes(1)
    await user.keyboard('{Alt>}{F10}{/Alt}')
    expect(screen.getByRole('toolbar')).toContainElement(
      document.activeElement as HTMLElement,
    )
    expect(onBlur).not.toHaveBeenCalled()

    act(() => (document.activeElement as HTMLElement).blur())
    expect(onBlur).toHaveBeenCalledTimes(1)
  })
})

describe('RichTextInput: the toolbar with the keyboard', () => {
  it('is one tab stop, and the arrows move inside it', async () => {
    const { user } = await mount({ defaultValue: 'one' })
    const toolbar = screen.getByRole('toolbar', { name: 'Text formatting' })

    await user.tab()
    expect(within(toolbar).getAllByRole('button')[0]).toHaveFocus()
    await user.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('textbox')).toHaveFocus()
  })

  it('keeps the focus on the button a key pressed', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'one' })

    await select(field, 'one')
    await user.keyboard(
      '{Alt>}{F10}{/Alt}{ArrowRight}{ArrowRight}{ArrowRight}{Enter}',
    )

    const bold = screen.getByRole('button', { name: 'Bold' })
    expect(document.activeElement).toBe(bold)
    expect(onChange).toHaveBeenLastCalledWith('**one**')
  })

  it('says each shortcut to the ear and to the eye', async () => {
    const { user } = await mount()
    const bold = screen.getByRole('button', { name: 'Bold' })

    expect(bold).toHaveAttribute('aria-keyshortcuts', 'Control+B')
    await user.hover(bold)
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Bold (Ctrl+B)',
    )
  })

  it('speaks the language of the app', async () => {
    render(
      <TuryMessagesProvider messages={{ richTextInput: { bold: 'Negrito' } }}>
        <RichTextInput ariaLabel="Policy" />
      </TuryMessagesProvider>,
    )

    expect(
      await screen.findByRole('button', { name: 'Negrito' }),
    ).toBeInTheDocument()
  })
})

describe('RichTextInput: the keys', () => {
  it.each([
    ['1', '# one'],
    ['2', '## one'],
    ['3', '### one'],
  ])('Ctrl+Alt+%s makes the line a title and back', async (level, written) => {
    const { field, onChange, user } = await mount({ defaultValue: 'one' })

    await placeAfter(field, 'one')
    await user.keyboard(`{Control>}{Alt>}${level}{/Alt}{/Control}`)
    expect(onChange).toHaveBeenLastCalledWith(written)

    await user.keyboard(`{Control>}{Alt>}${level}{/Alt}{/Control}`)
    expect(onChange).toHaveBeenLastCalledWith('one')
  })

  it('says and shows the keys of a Mac on a Mac', async () => {
    const platform = vi
      .spyOn(navigator, 'platform', 'get')
      .mockReturnValue('MacIntel')

    try {
      const { user } = await mount()
      const numbers = screen.getByRole('button', { name: 'Numbered list' })

      expect(numbers).toHaveAttribute('aria-keyshortcuts', 'Meta+Shift+7')
      await user.hover(numbers)
      expect(await screen.findByRole('tooltip')).toHaveTextContent('⌘⇧7')
    } finally {
      platform.mockRestore()
    }
  })
})

describe('RichTextInput: the style of a line', () => {
  it('goes back to plain text from the menu', async () => {
    const { field, onChange, user } = await mount({ defaultValue: '## one' })

    await placeAfter(field, 'one')
    await user.click(screen.getByRole('button', { name: /^Text style: / }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Normal text' }),
    )

    expect(onChange).toHaveBeenLastCalledWith('one')
  })
})

describe('RichTextInput: links without a selection', () => {
  async function openLink(user: Awaited<ReturnType<typeof mount>>['user']) {
    await user.keyboard('{Control>}k{/Control}')

    return screen.findByLabelText('Link address')
  }

  it('writes the address where the cursor is, linked', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'see ' })

    await placeAfter(field, 'see')
    await user.type(await openLink(user), 'acme.com{Enter}')

    expect(onChange).toHaveBeenLastCalledWith(
      expect.stringContaining('[acme.com](https://acme.com'),
    )
  })

  it('refuses to link to nothing', async () => {
    const { field, onChange, user } = await mount({ defaultValue: 'see' })

    await placeAfter(field, 'see')
    await user.type(await openLink(user), '{Enter}')

    expect(await screen.findByLabelText('Link address')).toBeInvalid()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('links an address written whole, and leaves a word with a dot alone', async () => {
    const { field, user } = await mount({ defaultValue: 'at' })

    await placeAfter(field, 'at')
    await user.paste(copied({ text: ' shop.co or https://acme.com ' }))

    expect(field).toHaveTextContent('at shop.co or https://acme.com')
    expect(
      within(field)
        .getAllByText(/./, { selector: 'a' })
        .map((address) => address.textContent),
    ).toEqual(['https://acme.com'])
  })
})
