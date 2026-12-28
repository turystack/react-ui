import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { RichTextInput } from './rich-text-input'

// The file of the editor is gone: a release happened while the page was open.
vi.mock('./rich-text-input.editor', () => {
  throw new Error('Failed to fetch dynamically imported module')
})

it('lets the person write in a plain field when the editor cannot be loaded', async () => {
  const onChange = vi.fn()
  render(
    <RichTextInput
      ariaLabel="Policy"
      defaultValue="**One**"
      onChange={onChange}
    />,
  )

  expect(screen.getByRole('status')).toHaveTextContent('Loading the editor')

  const field = await screen.findByRole('textbox', { name: 'Policy' })
  expect(field).toHaveValue('**One**')
  await userEvent.type(field, '!')
  expect(onChange).toHaveBeenLastCalledWith('**One**!')
  await userEvent.clear(field)
  expect(onChange).toHaveBeenLastCalledWith(null)
})
