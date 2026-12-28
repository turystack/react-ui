/**
 * The initials an avatar shows when it has no photo: "Ana Souza" → "AS",
 * "Acme Logistics" → "AL"; one word gives its first two letters, and a blank
 * name gives nothing. Shared by AccountMenu and ScopeSwitcher.
 */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)

  if (words.length === 0) {
    return ''
  }

  return (
    words.length > 1
      ? `${words[0][0]}${words[words.length - 1][0]}`
      : words[0].slice(0, 2)
  ).toUpperCase()
}
