import { act, renderHook } from '@testing-library/react'
import { StrictMode, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clearFormDrafts,
  type FormDraftSource,
  type UseFormDraftOptions,
  useFormDraft,
} from './use-form-draft'

type Values = {
  customer: { document: string; name: string }
  day: Date | null
  lines: { file?: File; note: string }[]
  note?: string
  password: string
  title: string
}

const EMPTY: Values = {
  customer: { document: '', name: '' },
  day: null,
  lines: [],
  password: '',
  title: '',
}

const DAY = 24 * 60 * 60 * 1000

/** A form with the three methods the hook asks for, as React Hook Form answers them. */
function formOf(defaults: Values = EMPTY) {
  let defaultValues = defaults
  let values = defaults
  const callbacks = new Set<
    (state: { defaultValues?: unknown; values: Values }) => void
  >()

  function announce() {
    for (const callback of callbacks) {
      callback({ defaultValues, values })
    }
  }

  const source: FormDraftSource<Values> = {
    getValues: () => values,
    reset: (next = defaultValues, options) => {
      values = next
      defaultValues = options?.keepDefaultValues ? defaultValues : next
      announce()
    },
    subscribe: ({ callback }) => {
      callbacks.add(callback)

      return () => callbacks.delete(callback)
    },
  }

  return {
    ...source,
    defaults: () => defaultValues,
    type: (change: Partial<Values>) => {
      values = { ...values, ...change }
      announce()
    },
  }
}

type Options = Partial<Omit<UseFormDraftOptions<Values>, 'form'>>

/** One tab: the address is a state of its own, as a router keeps it. */
function open(
  form: ReturnType<typeof formOf>,
  options: Options = {},
  strict = false,
) {
  const address: { key: string | undefined } = { key: options.draftKey }
  const view = renderHook(
    (changes: Options) => {
      const [draftKey, setDraftKey] = useState(options.draftKey)

      address.key = draftKey

      return {
        go: setDraftKey,
        ...useFormDraft<Values>({
          name: 'event',
          onDraftKeyChange: setDraftKey,
          scope: ['user_1', 'organization_1'],
          ...options,
          ...changes,
          draftKey,
          form,
        }),
      }
    },
    { initialProps: {}, wrapper: strict ? StrictMode : undefined },
  )

  return { address, ...view }
}

function wait(milliseconds = 500) {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

function stored() {
  return Object.keys(localStorage)
}

/** Types in a form, waits for the draft and closes the tab. */
function leaveDraft(change: Partial<Values>, options: Options = {}): string {
  const form = formOf()
  const tab = open(form, options)

  act(() => form.type(change))
  wait()
  tab.unmount()

  return tab.address.key ?? ''
}

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useFormDraft', () => {
  it('starts empty with no key, and the key is born with the first change stored', () => {
    const form = formOf()
    const { address, result } = open(form)

    wait()
    expect(address.key).toBeUndefined()
    expect(result.current.restored).toBe(false)

    act(() => form.type({ title: 'Down' }))
    expect(address.key).toBeUndefined()

    wait()
    expect(address.key).toMatch(/^[a-z0-9]{16}$/)
    expect(result.current.savedAt).toEqual(new Date())
    expect(stored()).toHaveLength(1)
  })

  it('gives back what was typed when the address carries the key, over the defaults', () => {
    const day = new Date('2027-01-10T12:00:00.000Z')
    const draftKey = leaveDraft({
      customer: { document: '', name: 'Ana' },
      day,
      lines: [{ note: 'first' }],
      title: 'Downwind',
    })
    const form = formOf()
    const { result } = open(form, { draftKey })

    expect(form.getValues()).toEqual({
      ...EMPTY,
      customer: { document: '', name: 'Ana' },
      day,
      lines: [{ note: 'first' }],
      title: 'Downwind',
    })
    expect(form.getValues().day).toBeInstanceOf(Date)
    expect(form.defaults()).toBe(EMPTY)
    expect(result.current.restored).toBe(true)
  })

  it('restores once under StrictMode, and keeps writing to the same draft', () => {
    const draftKey = leaveDraft({ title: 'Downwind' })
    const form = formOf()
    const { address, result } = open(form, { draftKey }, true)

    expect(result.current.restored).toBe(true)

    act(() => form.type({ title: 'Downwind to Cumbuco' }))
    wait()
    expect(address.key).toBe(draftKey)
    expect(stored()).toHaveLength(1)
  })

  it('keeps two tabs apart', () => {
    const first = leaveDraft({ title: 'First' })
    const second = leaveDraft({ title: 'Second' })
    const form = formOf()

    expect(first).not.toBe(second)
    open(form, { draftKey: first })
    expect(form.getValues().title).toBe('First')
  })

  it.each([
    ['another person', { scope: ['user_2', 'organization_1'] }],
    ['another business', { scope: ['user_1', 'organization_2'] }],
    ['another form', { name: 'product' }],
    ['another version of the shape', { version: 2 }],
  ])(
    'gives nothing to %s, and takes the dead key out of the address',
    (_, change) => {
      const draftKey = leaveDraft({ title: 'Downwind' })
      const form = formOf()
      const { address, result } = open(form, { ...change, draftKey })

      expect(form.getValues()).toBe(EMPTY)
      expect(address.key).toBeUndefined()
      expect(result.current.restored).toBe(false)
    },
  )

  it('stays off while the owner is unknown, and restores once it is', () => {
    const draftKey = leaveDraft({ title: 'Downwind' })
    const form = formOf()
    const { address, rerender, result } = open(form, {
      draftKey,
      scope: ['user_1', undefined],
    })

    expect(address.key).toBe(draftKey)
    expect(result.current.restored).toBe(false)

    rerender({ scope: ['user_1', 'organization_1'] })
    expect(form.getValues().title).toBe('Downwind')
  })

  it('writes nothing when turned off', () => {
    const form = formOf()
    const { address } = open(form, { enabled: false })

    act(() => form.type({ title: 'Downwind' }))
    wait()
    expect(address.key).toBeUndefined()
    expect(stored()).toEqual([])
  })

  it('drops a draft past its age, by default seven days', () => {
    const draftKey = leaveDraft({ title: 'Downwind' })

    vi.setSystemTime(Date.now() + 7 * DAY)

    const form = formOf()

    open(form, { draftKey })
    expect(form.getValues()).toBe(EMPTY)
    expect(stored()).toEqual([])
  })

  it('sweeps expired drafts of anyone, and leaves what is not a draft', () => {
    leaveDraft({ title: 'Old' }, { maxAge: 1000, scope: ['user_2'] })
    localStorage.setItem('theme', 'dark')
    vi.setSystemTime(Date.now() + 2000)
    open(formOf())

    expect(stored()).toEqual(['theme'])
  })

  it.each([
    'not json',
    '{}',
    '{"expiresAt":99999999999999,"savedAt":1,"values":null,"version":1}',
  ])('survives a broken record: %s', (text) => {
    const draftKey = leaveDraft({ title: 'Downwind' })

    localStorage.setItem(stored()[0], text)

    const form = formOf()

    open(form, { draftKey })
    expect(form.getValues()).toBe(EMPTY)
  })

  it('looks up no key it could not have created', () => {
    const { address } = open(formOf(), { draftKey: '../../other' })

    expect(address.key).toBeUndefined()
  })

  it('never stores a secret, a file or what was omitted', () => {
    const draftKey = leaveDraft(
      {
        customer: { document: '123.456.789-09', name: 'Ana' },
        lines: [{ file: new File(['bytes'], 'photo.png'), note: 'private' }],
        password: 'hunter2',
        title: 'Downwind',
      },
      { omit: ['customer.document', 'lines.note'] },
    )
    const text = localStorage.getItem(stored()[0])

    expect(text).toContain('Ana')
    expect(text).not.toMatch(/hunter2|123\.456|private|photo\.png/)

    const form = formOf({
      ...EMPTY,
      customer: { document: 'asked again', name: '' },
    })

    open(form, { draftKey })
    expect(form.getValues()).toMatchObject({
      customer: { document: 'asked again', name: 'Ana' },
      password: '',
      title: 'Downwind',
    })
  })

  it('takes a change to an omitted field alone as nothing to keep', () => {
    const form = formOf()
    const { address } = open(form)

    act(() => form.type({ password: 'hunter2' }))
    wait()
    expect(address.key).toBeUndefined()
  })

  it('brings back a field the person emptied, whatever its default is', () => {
    const defaults = { ...EMPTY, note: 'suggested' }
    const first = formOf(defaults)
    const tab = open(first)

    act(() => first.type({ note: undefined, title: 'Downwind' }))
    wait()
    tab.unmount()

    const form = formOf(defaults)

    open(form, { draftKey: tab.address.key })
    expect(form.getValues().note).toBeUndefined()
  })

  it('forgets the draft when the person undoes everything', () => {
    const form = formOf()
    const { address } = open(form)

    act(() => form.type({ title: 'Downwind' }))
    wait()
    act(() => form.type({ title: '' }))
    wait()

    expect(address.key).toBeUndefined()
    expect(stored()).toEqual([])
  })

  it('clears after the submit and is not born again from the form that stays', () => {
    const form = formOf()
    const { address, result } = open(form)

    act(() => form.type({ title: 'Downwind' }))
    wait()
    act(() => form.type({ title: 'Downwind to Cumbuco' }))
    act(() => result.current.clear())
    act(() => form.type({}))
    wait()

    expect(form.getValues().title).toBe('Downwind to Cumbuco')
    expect(address.key).toBeUndefined()
    expect(stored()).toEqual([])

    act(() => form.reset(form.getValues()))
    wait()
    expect(stored()).toEqual([])
  })

  it('starts over: the draft goes and the form is back at its defaults', () => {
    const draftKey = leaveDraft({ title: 'Downwind' })
    const form = formOf()
    const { address, result } = open(form, { draftKey })

    act(() => result.current.discard())
    wait()

    expect(form.getValues()).toBe(EMPTY)
    expect(result.current.restored).toBe(false)
    expect(result.current.savedAt).toBeUndefined()
    expect(address.key).toBeUndefined()
    expect(stored()).toEqual([])
  })

  it('stores the last words when the form closes before the pause', () => {
    const form = formOf()
    const tab = open(form)

    act(() => form.type({ title: 'Down' }))
    wait()
    act(() => form.type({ title: 'Downwind' }))
    tab.unmount()

    const next = formOf()

    open(next, { draftKey: tab.address.key })
    expect(next.getValues().title).toBe('Downwind')
  })

  it('stores the last words when the page is hidden for good', () => {
    const form = formOf()

    open(form)
    act(() => form.type({ title: 'Down' }))
    wait()
    act(() => form.type({ title: 'Downwind' }))
    window.dispatchEvent(new Event('pagehide'))

    expect(localStorage.getItem(stored()[0])).toContain('Downwind')
  })

  it('creates no draft while the page is left, whose address is no longer its own', () => {
    const onDraftKeyChange = vi.fn()
    const form = formOf()
    const { unmount } = renderHook(() =>
      useFormDraft<Values>({
        draftKey: undefined,
        form,
        name: 'event',
        onDraftKeyChange,
        scope: ['user_1'],
      }),
    )

    form.type({ title: 'Down' })
    unmount()

    expect(onDraftKeyChange).not.toHaveBeenCalled()
    expect(stored()).toEqual([])
  })

  it('swaps drafts when the address changes under the same form', () => {
    const second = leaveDraft({ title: 'Second' })
    const form = formOf()
    const { address, result } = open(form)

    act(() => form.type({ title: 'First' }))
    wait()

    const first = address.key

    act(() => form.type({ title: 'First, longer' }))
    act(() => result.current.go(second))
    expect(form.getValues().title).toBe('Second')

    act(() => result.current.go(first))
    expect(form.getValues().title).toBe('First, longer')
  })

  it('puts the key back when a link took it out of the address', () => {
    const form = formOf()
    const { address, result } = open(form)

    act(() => form.type({ title: 'Down' }))
    wait()

    const draftKey = address.key

    act(() => result.current.go(undefined))
    expect(form.getValues().title).toBe('Down')

    act(() => form.type({ title: 'Downwind' }))
    wait()
    expect(address.key).toBe(draftKey)
    expect(stored()).toHaveLength(1)
  })

  it('works with the storage full: no key, and the form is untouched', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })

    const form = formOf()
    const { address } = open(form)

    act(() => form.type({ title: 'Downwind' }))
    wait()
    expect(address.key).toBeUndefined()
    expect(form.getValues().title).toBe('Downwind')
  })

  it.each([
    [
      'blocked',
      {
        get: () => {
          throw new DOMException('denied', 'SecurityError')
        },
      },
    ],
    ['missing', { get: () => undefined }],
  ])('works with the storage %s', (_, descriptor) => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')

    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      ...descriptor,
    })

    try {
      const form = formOf()
      const tab = open(form, { draftKey: 'abcdef0123456789' })

      act(() => form.type({ title: 'Downwind' }))
      wait()
      act(() => tab.result.current.discard())
      clearFormDrafts()

      expect(tab.address.key).toBeUndefined()
      expect(form.getValues()).toBe(EMPTY)
      tab.unmount()
    } finally {
      Object.defineProperty(
        globalThis,
        'localStorage',
        original as PropertyDescriptor,
      )
    }
  })

  it('keeps the last draft that fits', () => {
    const form = formOf()

    open(form, { maxSize: 400 })
    act(() => form.type({ title: 'Downwind' }))
    wait()
    act(() => form.type({ title: 'x'.repeat(400) }))
    wait()

    expect(localStorage.getItem(stored()[0])).toContain('Downwind')
  })

  it('erases every draft at sign-out, and a form still open writes no more', () => {
    leaveDraft({ title: 'Other' }, { scope: ['user_2'] })
    localStorage.setItem('theme', 'dark')

    const form = formOf()
    const tab = open(form)

    act(() => form.type({ title: 'Downwind' }))
    wait()
    act(() => form.type({ title: 'Downwind to Cumbuco' }))
    clearFormDrafts()
    wait()
    tab.unmount()

    expect(stored()).toEqual(['theme'])
  })
})
