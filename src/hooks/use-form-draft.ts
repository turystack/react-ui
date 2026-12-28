import { useDebounceCallback, useLatest } from '@turystack/react-hooks'
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import {
  encodeFormDraft,
  fingerprintOf,
  formDraftGeneration,
  formDraftPlaceOf,
  isFormDraftKey,
  newFormDraftKey,
  readFormDraft,
  removeFormDraft,
  sweepFormDrafts,
  writeFormDraft,
} from '@/support/form-draft-storage'

export { clearFormDrafts } from '@/support/form-draft-storage'

const DAY = 24 * 60 * 60 * 1000

/** Typing without a pause still saves this often. */
const LONGEST_WAIT = 5000

/**
 * What the hook asks of a form. React Hook Form's `useForm()` already is one;
 * any other form state fits by offering these three.
 */
export type FormDraftSource<TValues extends object> = {
  getValues: () => NoInfer<TValues>
  reset: (
    values?: NoInfer<TValues>,
    options?: {
      keepDefaultValues?: boolean
    },
  ) => void
  subscribe: (subscription: {
    callback: (state: { defaultValues?: unknown; values: TValues }) => void
    formState: {
      values: true
    }
  }) => () => void
}

/** A field by name, or one inside it by a dotted path. A path goes through lists: `lines.note` is the note of every line. */
export type FormDraftPath<TValues extends object> =
  | (keyof TValues & string)
  | `${keyof TValues & string}.${string}`

/**
 * - `form` is what is kept. The draft restores **over** its default values, so
 *   the form stays dirty and `useUnsaved` still guards the way out
 * - `name` tells one form from another (`event`, `product`)
 * - `scope` is whose draft it is: the person and the business they act for. A
 *   part still `undefined` keeps the hook off, so nothing is written under
 *   the wrong owner
 * - `draftKey` is the key as the address has it now, and `onDraftKeyChange`
 *   writes it there (`undefined` takes it out). Replace the history entry
 *   instead of pushing one. The hook knows no router
 * - `omit` lists what is never stored. Fields named as a password, a code or
 *   a card number, and files, are left out on their own
 * - `version` goes up when the shape of the values changes: a draft of another
 *   version is dropped, never half read
 * - `maxAge` is how long a draft lasts after the last change, in milliseconds
 * - `maxSize` is the largest draft stored, in characters
 * - `delay` is the pause in typing that saves, in milliseconds
 * - `enabled` turns it off without breaking the rules of hooks, as when the
 *   same form edits a record that already exists
 */
export type UseFormDraftOptions<TValues extends object> = {
  delay?: number
  draftKey: string | undefined
  enabled?: boolean
  form: FormDraftSource<TValues>
  maxAge?: number
  maxSize?: number
  name: string
  omit?: readonly FormDraftPath<TValues>[]
  onDraftKeyChange: (draftKey: string | undefined) => void
  scope: readonly (string | undefined)[]
  version?: number | string
}

/**
 * - `restored` says what is on screen came from a draft: tell the person, and
 *   offer to start over
 * - `savedAt` is when the draft on screen was last stored
 * - `discard` erases the draft and puts the form back to its default values
 * - `clear` erases the draft and leaves the form alone: after the submit
 *   succeeds, before navigating, and when the person leaves without saving
 */
export type UseFormDraftReturn = {
  clear: () => void
  discard: () => void
  restored: boolean
  savedAt: Date | undefined
}

/**
 * Keeps what the person typed in a long form in this browser, under a key in
 * the address: a reload, a closed tab or an expired session gives it back.
 *
 * With no key in the address the form starts empty; the key is born with the
 * first change that is stored, so two tabs hold two drafts. When the storage
 * is full, blocked or missing, the form works the same and no key appears.
 *
 * The draft is plain text on the person's computer. Leave out of it, with
 * `omit`, the personal data the form can ask for again (a document, a health
 * note), and call `clearFormDrafts` when the person signs out.
 */
export function useFormDraft<TValues extends object>({
  delay = 500,
  draftKey,
  enabled = true,
  form,
  maxAge = 7 * DAY,
  maxSize = 200_000,
  name,
  omit = [],
  onDraftKeyChange,
  scope,
  version = 1,
}: UseFormDraftOptions<TValues>): UseFormDraftReturn {
  const owners = scope.filter((part) => part !== undefined && part !== '')
  const known = scope.length > 0 && owners.length === scope.length
  const place =
    enabled && known ? formDraftPlaceOf(owners as string[], name) : undefined
  const [restored, setRestored] = useState(false)
  const [savedAt, setSavedAt] = useState<Date>()
  const latest = useLatest({
    draftKey,
    form,
    maxAge,
    maxSize,
    omit,
    onDraftKeyChange,
    version,
  })
  // The draft this form writes to: its key, and the place the key belongs to.
  const held = useRef<{ key: string; place: string }>(undefined)
  // What the storage, or an erased draft, already answered for.
  const settled = useRef<string>(undefined)
  const generation = useRef(formDraftGeneration())

  const drop = useCallback(() => {
    if (held.current) {
      removeFormDraft(held.current.place + held.current.key)
      held.current = undefined
    }

    if (latest.current.draftKey !== undefined) {
      latest.current.onDraftKeyChange(undefined)
    }

    setRestored(false)
    setSavedAt(undefined)
  }, [latest])

  /** `leaving` stores what already has a key and never touches the address, which by then may be another page's. */
  const save = useCallback(
    (at: string, defaultValues: unknown, leaving: boolean) => {
      const { form, maxAge, maxSize, omit, version } = latest.current

      if (generation.current !== formDraftGeneration()) {
        return
      }

      const encoded = encodeFormDraft(form.getValues(), omit)
      const fingerprint = fingerprintOf(encoded)

      if (fingerprint === settled.current) {
        return
      }

      const untouched =
        fingerprint === fingerprintOf(encodeFormDraft(defaultValues, omit))

      if (untouched) {
        if (!leaving) {
          settled.current = fingerprint
          drop()
        }

        return
      }

      if (leaving && held.current === undefined) {
        return
      }

      const key = held.current?.key ?? newFormDraftKey()
      const stored = writeFormDraft(at + key, {
        encoded,
        maxAge,
        maxSize,
        version,
      })

      if (stored === undefined) {
        return
      }

      settled.current = fingerprint
      held.current = {
        key,
        place: at,
      }

      if (!leaving) {
        setSavedAt(stored)

        if (latest.current.draftKey !== key) {
          latest.current.onDraftKeyChange(key)
        }
      }
    },
    [drop, latest],
  )

  const saveSoon = useDebounceCallback(save, delay, {
    maxWait: LONGEST_WAIT,
  })
  const pending = useRef<{ at: string; defaultValues: unknown }>(undefined)

  const cancel = useCallback(() => {
    pending.current = undefined
    saveSoon.cancel()
  }, [saveSoon])

  const saveNow = useCallback(() => {
    if (pending.current) {
      const { at, defaultValues } = pending.current

      cancel()
      save(at, defaultValues, true)
    }
  }, [cancel, save])

  // Before the first paint, so the person never sees the form empty and then full.
  useLayoutEffect(() => {
    const { form, omit, version } = latest.current
    const own =
      held.current?.place === place &&
      (draftKey === undefined || held.current?.key === draftKey)

    if (place === undefined || own) {
      return
    }

    if (held.current) {
      // Another draft, or another owner: what was typed here stays in its own.
      saveNow()
      held.current = undefined
      form.reset()
      setRestored(false)
      setSavedAt(undefined)
    }

    if (draftKey === undefined) {
      return
    }

    const draft = isFormDraftKey(draftKey)
      ? readFormDraft(place + draftKey, version)
      : undefined

    if (draft === undefined) {
      latest.current.onDraftKeyChange(undefined)

      return
    }

    form.reset(draft.restore(form.getValues()), {
      keepDefaultValues: true,
    })
    held.current = {
      key: draftKey,
      place,
    }
    settled.current = fingerprintOf(encodeFormDraft(form.getValues(), omit))
    setRestored(true)
    setSavedAt(draft.savedAt)
  }, [draftKey, latest, place, saveNow])

  // Declared after the restore, so the restored values are not taken for typing.
  useLayoutEffect(() => {
    if (place === undefined) {
      return
    }

    const unsubscribe = form.subscribe({
      callback: ({ defaultValues }) => {
        pending.current = {
          at: place,
          defaultValues,
        }
        saveSoon(place, defaultValues, false)
      },
      formState: {
        values: true,
      },
    })

    window.addEventListener('pagehide', saveNow)

    return () => {
      unsubscribe()
      window.removeEventListener('pagehide', saveNow)
      saveNow()
    }
  }, [form.subscribe, place, saveNow, saveSoon])

  useEffect(sweepFormDrafts, [])

  const settle = useCallback(() => {
    const { form, omit } = latest.current

    cancel()
    settled.current = fingerprintOf(encodeFormDraft(form.getValues(), omit))
    drop()
  }, [cancel, drop, latest])

  const discard = useCallback(() => {
    latest.current.form.reset()
    settle()
  }, [latest, settle])

  return {
    clear: settle,
    discard,
    restored,
    savedAt,
  }
}
