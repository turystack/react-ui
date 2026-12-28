const PREFIX = 'tury.form-draft:'

const TAG = '$draft'

/**
 * Names that hold a secret or a card. They never reach the storage, whether or
 * not the form listed them: a forgotten `omit` must not write a password down.
 */
const SECRET_NAME =
  /(?:^|_)(?:password|passcode|senha|secret|token|otp|cvv|cvc|card_number|security_code)(?:_|$)/

/** The record behind one address: the values, encoded, and what expires them. */
type StoredDraft = {
  expiresAt: number
  savedAt: number
  values: unknown
  version: number | string
}

export type ReadFormDraft = {
  savedAt: Date
  /** The stored values over the current ones: what was left out keeps the current value. */
  restore: <TValues extends object>(current: TValues) => TValues
}

export type WriteFormDraftOptions = {
  encoded: unknown
  maxAge: number
  maxSize: number
  version: number | string
}

let generation = 0

/** Changes when every draft is cleared, so a form still open stops writing. */
export function formDraftGeneration(): number {
  return generation
}

/** The storage, or nothing: reading the property itself throws when it is blocked. */
function storageOf(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined
  } catch {
    return undefined
  }
}

function attempt<TResult>(action: () => TResult): TResult | undefined {
  try {
    return action()
  } catch {
    return undefined
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isPlain(value: object): value is Record<string, unknown> {
  const prototype = Object.getPrototypeOf(value)

  return prototype === Object.prototype || prototype === null
}

function isSecret(name: string): boolean {
  const snake = name
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[\s-]+/g, '_')
    .toLowerCase()

  return SECRET_NAME.test(snake)
}

function tagged(kind: string, value?: string) {
  return value === undefined
    ? {
        [TAG]: kind,
      }
    : {
        [TAG]: kind,
        value,
      }
}

function encode(
  value: unknown,
  omit: ReadonlySet<string>,
  path: string,
): unknown {
  if (value === null || typeof value === 'boolean') {
    return value
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : tagged('undefined')
  }

  if (typeof value === 'string') {
    // The address of a file in this page's memory: dead after a reload.
    return value.startsWith('blob:') ? tagged('omitted') : value
  }

  if (value === undefined) {
    return tagged('undefined')
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? tagged('undefined')
      : tagged('date', value.toISOString())
  }

  if (Array.isArray(value)) {
    return value.map((item) => encode(item, omit, path))
  }

  // A File, a Blob, a function, a class instance: nothing that comes back whole.
  if (typeof value !== 'object' || !isPlain(value)) {
    return tagged('omitted')
  }

  const encoded: Record<string, unknown> = {}

  for (const name of Object.keys(value).sort()) {
    const inner = path === '' ? name : `${path}.${name}`

    encoded[name] =
      omit.has(inner) || isSecret(name)
        ? tagged('omitted')
        : encode(value[name], omit, inner)
  }

  return encoded
}

function decode(encoded: unknown, current: unknown): unknown {
  if (Array.isArray(encoded)) {
    const items = Array.isArray(current) ? current : []

    return encoded
      .map((item, index) => decode(item, items[index]))
      .filter((item) => item !== undefined)
  }

  if (!isRecord(encoded)) {
    return encoded
  }

  switch (encoded[TAG]) {
    case 'date':
      return new Date(String(encoded.value))
    case 'omitted':
      return current
    case 'undefined':
      return undefined
    default: {
      const known = isRecord(current) ? current : {}

      return Object.fromEntries(
        Object.entries(encoded).map(([name, value]) => [
          name,
          decode(value, known[name]),
        ]),
      )
    }
  }
}

/** The values as the storage keeps them: dates tagged; secrets, files and `omit` left out. */
export function encodeFormDraft(
  values: unknown,
  omit: readonly string[],
): unknown {
  return encode(values, new Set(omit), '')
}

/** One text per content, to tell whether anything changed. An `undefined` field reads as an absent one. */
export function fingerprintOf(encoded: unknown): string | undefined {
  return JSON.stringify(encoded, (_, value) =>
    isRecord(value) && value[TAG] === 'undefined' ? undefined : value,
  )
}

/** Where the drafts of one form, for one person and business, live. */
export function formDraftPlaceOf(
  scope: readonly string[],
  name: string,
): string {
  return `${PREFIX}${[...scope, name].map(encodeURIComponent).join(':')}:`
}

/** The key comes from the address bar, so only the shape this module creates is looked up. */
export function isFormDraftKey(key: string): boolean {
  return /^[a-z0-9]{8,32}$/.test(key)
}

export function newFormDraftKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8))

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(
    '',
  )
}

function parsed(text: string | null): StoredDraft | undefined {
  const stored = text === null ? undefined : attempt(() => JSON.parse(text))

  return isRecord(stored) &&
    typeof stored.expiresAt === 'number' &&
    typeof stored.savedAt === 'number' &&
    isRecord(stored.values)
    ? (stored as StoredDraft)
    : undefined
}

export function removeFormDraft(address: string): void {
  attempt(() => storageOf()?.removeItem(address))
}

export function readFormDraft(
  address: string,
  version: number | string,
): ReadFormDraft | undefined {
  const stored = attempt(() => parsed(storageOf()?.getItem(address) ?? null))

  if (stored?.version !== version || stored.expiresAt <= Date.now()) {
    removeFormDraft(address)

    return undefined
  }

  return {
    restore: <TValues extends object>(current: TValues) =>
      ({
        ...current,
        ...(decode(stored.values, current) as Partial<TValues>),
      }) as TValues,
    savedAt: new Date(stored.savedAt),
  }
}

/** Whether it was written. Too large, or no room for it: what was there before stays. */
export function writeFormDraft(
  address: string,
  { encoded, maxAge, maxSize, version }: WriteFormDraftOptions,
): Date | undefined {
  const savedAt = Date.now()
  const text = JSON.stringify({
    expiresAt: savedAt + maxAge,
    savedAt,
    values: encoded,
    version,
  } satisfies StoredDraft)
  const storage = storageOf()

  if (storage === undefined || text.length > maxSize) {
    return undefined
  }

  return attempt(() => {
    storage.setItem(address, text)

    return new Date(savedAt)
  })
}

function removeWhere(matches: (text: string | null) => boolean): void {
  attempt(() => {
    const storage = storageOf()

    if (storage === undefined) {
      return
    }

    for (const address of Object.keys(storage)) {
      if (address.startsWith(PREFIX) && matches(storage.getItem(address))) {
        storage.removeItem(address)
      }
    }
  })
}

/** Takes out what expired, whoever it belongs to: nobody else comes back for it. */
export function sweepFormDrafts(): void {
  removeWhere((text) => (parsed(text)?.expiresAt ?? 0) <= Date.now())
}

/**
 * Erases every form draft this browser holds for this site. Call it when the
 * person signs out: a form still open stops writing from here on.
 */
export function clearFormDrafts(): void {
  generation += 1
  removeWhere(() => true)
}
