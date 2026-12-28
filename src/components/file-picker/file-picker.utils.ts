/**
 * The `accept` list split into its tokens: `.pdf`, `image/png`, `image/*`.
 * Blank tokens are dropped, so `"image/*, .pdf"` and `"image/*,.pdf"` agree.
 */
export function acceptTokens(accept: string | undefined): string[] {
  if (accept === undefined) {
    return []
  }

  return accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token !== '')
}

/**
 * Whether a file matches the `accept` list, by the rules the native picker
 * filters with: an extension against the file's name, a MIME type against the
 * declared type, and `kind/*` against the type's first half. No list accepts
 * everything. The native picker applies this to what it offers; a drop goes
 * around it, so the picker applies it again.
 */
export function matchesAccept(file: File, accept: string | undefined): boolean {
  const tokens = acceptTokens(accept)

  if (tokens.length === 0) {
    return true
  }

  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()

  return tokens.some((token) => {
    const isExtension = token.startsWith('.')
    const isWildcard = token.endsWith('/*')

    if (isExtension) {
      return name.endsWith(token)
    }

    if (isWildcard) {
      return type.startsWith(token.slice(0, -1))
    }

    return type === token
  })
}
