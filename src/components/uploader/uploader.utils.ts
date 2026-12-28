import type {
  UploaderImageBounds,
  UploaderImageDimensions,
} from './uploader.types'

/** Subtypes whose name is not what a person calls the file. */
const TYPE_NAMES: Record<string, string> = {
  'application/msword': 'DOC',
  'application/vnd.ms-excel': 'XLS',
  'application/vnd.ms-powerpoint': 'PPT',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    'PPTX',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'DOCX',
  'audio/mpeg': 'MP3',
  'text/plain': 'TXT',
  'video/quicktime': 'MOV',
}

/**
 * What a person calls one entry of an accept list: `.pdf` → `PDF`,
 * `image/png` → `PNG`, `image/svg+xml` → `SVG`. A wildcard (`image/*`) is
 * handed to `anyOfKind` with its kind, so the words stay the labels'.
 */
export function typeName(
  token: string,
  anyOfKind: (kind: string) => string,
): string {
  const lowered = token.trim().toLowerCase()
  const isExtension = lowered.startsWith('.')

  if (isExtension) {
    return lowered.slice(1).toUpperCase()
  }

  const [kind = lowered, subtype = ''] = lowered.split('/')

  if (subtype === '*') {
    return anyOfKind(kind)
  }

  const known = TYPE_NAMES[lowered]

  if (known !== undefined) {
    return known
  }

  // `svg+xml` is SVG; `x-icon` is ICON.
  const bare = subtype.split('+')[0]?.replace(/^x-/, '') ?? subtype

  return bare.toUpperCase()
}

/**
 * The accept list as one phrase in the reader's locale: "PNG, JPEG, or PDF".
 * A name two entries share (`image/png` and `.png`) is said once.
 */
export function typeList(
  accept: string[],
  anyOfKind: (kind: string) => string,
  locale: string | undefined,
): string {
  const names = [
    ...new Set(accept.map((token) => typeName(token, anyOfKind))),
  ].filter((name) => name !== '')

  return new Intl.ListFormat(locale, {
    type: 'disjunction',
  }).format(names)
}

/** Whether the bounds constrain anything at all. */
export function hasImageBounds(bounds: UploaderImageBounds | undefined) {
  if (bounds === undefined) {
    return false
  }

  return Object.values(bounds).some((value) => value !== undefined)
}

/** Whether an image's pixels fall outside any of the bounds. */
export function outOfBounds(
  dimensions: UploaderImageDimensions,
  bounds: UploaderImageBounds,
): boolean {
  const { height, width } = dimensions
  const { maxHeight, maxWidth, minHeight, minWidth } = bounds
  const tooWide = maxWidth !== undefined && width > maxWidth
  const tooTall = maxHeight !== undefined && height > maxHeight
  const tooNarrow = minWidth !== undefined && width < minWidth
  const tooShort = minHeight !== undefined && height < minHeight

  return tooWide || tooTall || tooNarrow || tooShort
}

/**
 * An image's pixels, read by decoding it in the browser. Undefined when the
 * file is not an image or the browser cannot decode it — the caller lets it
 * through, since the backend measures again from the bytes (UPL-3).
 */
export async function readImageDimensions(
  file: File,
): Promise<UploaderImageDimensions | undefined> {
  const isImage = file.type.startsWith('image/')
  const canDecode = typeof createImageBitmap === 'function'

  if (!(isImage && canDecode)) {
    return undefined
  }

  try {
    const bitmap = await createImageBitmap(file)
    const dimensions = {
      height: bitmap.height,
      width: bitmap.width,
    }

    bitmap.close()

    return dimensions
  } catch {
    return undefined
  }
}
