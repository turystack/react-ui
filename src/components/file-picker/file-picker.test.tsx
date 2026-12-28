import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { FilePicker } from './file-picker'
import type { FileRejection } from './file-picker.types'

function file(name: string, size = 10) {
  const made = new File(['x'], name, { type: 'text/csv' })

  Object.defineProperty(made, 'size', { value: size })

  return made
}

function drop(target: Element, files: File[]) {
  const event = new Event('drop', { bubbles: true, cancelable: true })

  Object.defineProperty(event, 'dataTransfer', { value: { files } })
  target.dispatchEvent(event)
}

describe('FilePicker', () => {
  it('hands over what was chosen', async () => {
    const onSelect = vi.fn()

    render(<FilePicker onSelect={onSelect} />)

    await userEvent.upload(
      screen.getByTestId('file-picker-input'),
      file('rows.csv'),
    )

    expect(onSelect).toHaveBeenCalledOnce()
    expect(onSelect.mock.calls[0][0][0].name).toBe('rows.csv')
  })

  it('takes a dropped file the same way', () => {
    const onSelect = vi.fn()

    render(<FilePicker onSelect={onSelect} />)
    drop(screen.getByTestId('file-picker-dropzone'), [file('dropped.csv')])

    expect(onSelect).toHaveBeenCalledOnce()
  })

  it('refuses a file over the size limit and says which', () => {
    const onSelect = vi.fn()
    const onReject = vi.fn()

    render(
      <FilePicker maxFileSize={5} onReject={onReject} onSelect={onSelect} />,
    )
    drop(screen.getByTestId('file-picker-dropzone'), [file('big.csv', 99)])

    expect(onSelect).not.toHaveBeenCalled()

    const [rejections] = onReject.mock.calls[0] as [FileRejection[]]

    expect(rejections).toHaveLength(1)
    expect(rejections[0].reason).toBe('maxFileSize')
  })

  /**
   * The picker holds nothing, so `count` is how the owner tells it what is
   * already there. Without it the limit would only ever count one drop.
   */
  it('counts what the owner already holds against maxFiles', () => {
    const onSelect = vi.fn()
    const onReject = vi.fn()

    render(
      <FilePicker
        count={2}
        maxFiles={3}
        onReject={onReject}
        onSelect={onSelect}
      />,
    )
    drop(screen.getByTestId('file-picker-dropzone'), [
      file('a.csv'),
      file('b.csv'),
    ])

    expect(onSelect.mock.calls[0][0]).toHaveLength(1)

    const [rejections] = onReject.mock.calls[0] as [FileRejection[]]

    expect(rejections[0].reason).toBe('maxFiles')
  })

  it('never fires onSelect with nothing in it', () => {
    const onSelect = vi.fn()

    render(<FilePicker maxFiles={1} onSelect={onSelect} />)
    drop(screen.getByTestId('file-picker-dropzone'), [])

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('takes nothing while disabled', () => {
    const onSelect = vi.fn()

    render(<FilePicker disabled onSelect={onSelect} />)
    drop(screen.getByTestId('file-picker-dropzone'), [file('a.csv')])

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('names its parts so a theme can reach them', () => {
    render(<FilePicker accept=".csv" onSelect={vi.fn()} />)

    const zone = screen.getByTestId('file-picker-dropzone')

    expect(screen.getByTestId('file-picker-zone')).toHaveClass(
      'file-picker-root',
    )
    expect(screen.getByTestId('file-picker-zone')).toHaveAttribute(
      'data-size',
      'md',
    )
    expect(zone).toHaveClass('file-picker-dropzone')
    expect(zone.querySelector('.file-picker-hint')).toBeInTheDocument()
    expect(zone.querySelector('.file-picker-accepted')).toBeInTheDocument()
  })

  it('lets the owner name it for its own test ids', () => {
    render(<FilePicker onSelect={vi.fn()} testId="uploader" />)

    expect(screen.getByTestId('uploader-dropzone')).toBeInTheDocument()
  })
})

describe('FilePicker by hand', () => {
  function dragOver(target: Element) {
    const event = new Event('dragover', { bubbles: true, cancelable: true })

    act(() => {
      target.dispatchEvent(event)
    })

    return event
  }

  it('opens the file dialog of the system when pressed', async () => {
    const click = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined)

    const { rerender } = render(<FilePicker onSelect={vi.fn()} />)

    await userEvent.click(screen.getByTestId('file-picker-dropzone'))
    expect(click).toHaveBeenCalledOnce()

    rerender(<FilePicker disabledReason="No permission" onSelect={vi.fn()} />)
    await userEvent.click(screen.getByTestId('file-picker-dropzone'))
    expect(click).toHaveBeenCalledOnce()

    click.mockRestore()
  })

  it('shows it would take the file held over it, and not once it leaves', () => {
    render(<FilePicker onSelect={vi.fn()} />)

    const zone = screen.getByTestId('file-picker-dropzone')
    const resting = zone.className

    // without preventDefault the browser opens the file instead of dropping it
    expect(dragOver(zone).defaultPrevented).toBe(true)
    expect(zone.className).not.toBe(resting)

    fireEvent.dragLeave(zone)
    expect(zone.className).toBe(resting)
  })

  it('does not invite a drop it would refuse', () => {
    render(<FilePicker disabledReason="No permission" onSelect={vi.fn()} />)

    const zone = screen.getByTestId('file-picker-dropzone')
    const resting = zone.className

    expect(dragOver(zone).defaultPrevented).toBe(true)
    expect(zone.className).toBe(resting)
  })

  it('takes the files that fit and says why each other one did not', () => {
    const onReject = vi.fn()
    const onSelect = vi.fn()

    render(
      <FilePicker
        accept=".csv"
        maxFileSize={50}
        onReject={onReject}
        onSelect={onSelect}
      />,
    )
    act(() =>
      drop(screen.getByTestId('file-picker-dropzone'), [
        file('rows.csv'),
        file('photo.png'),
        file('big.csv', 99),
      ]),
    )

    expect(onSelect.mock.calls[0][0].map((taken: File) => taken.name)).toEqual([
      'rows.csv',
    ])
    expect(
      (onReject.mock.calls[0][0] as FileRejection[]).map(
        ({ file: refused, reason }) => [refused.name, reason],
      ),
    ).toEqual([
      ['photo.png', 'accept'],
      ['big.csv', 'maxFileSize'],
    ])
  })
})
