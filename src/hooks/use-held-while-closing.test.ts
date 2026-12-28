import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useHeldWhileClosing } from './use-held-while-closing'

type Input = {
  open: boolean | undefined
  value: string
}

function mount(open: boolean | undefined) {
  return renderHook(
    ({ open: isOpen, value }: Input) => useHeldWhileClosing(isOpen, value),
    {
      initialProps: {
        open,
        value: 'first',
      },
    },
  )
}

describe('useHeldWhileClosing', () => {
  it('follows the value while open and keeps the last one once closing', () => {
    const { rerender, result } = mount(true)

    rerender({ open: true, value: 'second' })
    expect(result.current).toBe('second')

    rerender({ open: false, value: 'third' })
    expect(result.current).toBe('second')

    rerender({ open: true, value: 'fourth' })
    expect(result.current).toBe('fourth')
  })

  it('stays live when nobody controls it', () => {
    const { rerender, result } = mount(undefined)

    rerender({ open: undefined, value: 'second' })
    expect(result.current).toBe('second')
  })
})
