/**
 * The numeric date shape of a locale — field order and separators — read
 * from `Intl`, never written by hand.
 *
 * A fixed `dd/MM/yyyy` made an en-US app show 03/04 for the 3rd of April,
 * which its users read as March 4th. One locale per app means the inputs
 * write a date the way that locale's users read one: en-US MM/dd/yyyy, en-GB
 * and pt-BR dd/MM/yyyy, de-DE dd.MM.yyyy, ja yyyy/MM/dd. The pattern this
 * returns is a date-fns pattern, so it goes through `formatDatePattern` like
 * any explicit one and the digits stay the locale's.
 */
type NumericField = 'day' | 'month' | 'year'

const TOKEN_OF: Record<NumericField, string> = {
  day: 'dd',
  month: 'MM',
  year: 'yyyy',
}

const SAMPLE = new Date(2026, 0, 5)

const patterns = new Map<string, string>()

const orders = new Map<string, NumericField[]>()

const digitMaps = new Map<string, Map<string, string>>()

function isNumericField(type: string): type is NumericField {
  return type === 'day' || type === 'month' || type === 'year'
}

function partsOf(locale: string): Intl.DateTimeFormatPart[] {
  // The fields `formatDatePattern` prints are Gregorian, so the shape is
  // read in that calendar too (fa would otherwise answer in its own).
  return new Intl.DateTimeFormat(locale, {
    calendar: 'gregory',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(SAMPLE)
}

/** Quotes a literal so no letter in it is read as a date-fns token. */
function quoted(literal: string): string {
  return `'${literal.replaceAll("'", "''")}'`
}

/** The locale's numeric date as a date-fns pattern, e.g. `MM/dd/yyyy`. */
export function numericDatePatternOf(locale: string): string {
  const cached = patterns.get(locale)

  if (cached) {
    return cached
  }

  const pattern = partsOf(locale)
    .map((part) => {
      if (isNumericField(part.type)) {
        return TOKEN_OF[part.type]
      }

      // Plain punctuation stays bare so the pattern reads as itself.
      return /^[^A-Za-z']*$/.test(part.value) &&
        !/[^\x20-\x7e]/.test(part.value)
        ? part.value
        : quoted(part.value)
    })
    .join('')

  patterns.set(locale, pattern)

  return pattern
}

/** The order the locale writes day, month and year in. */
export function numericDateOrderOf(locale: string): NumericField[] {
  const cached = orders.get(locale)

  if (cached) {
    return cached
  }

  const order = partsOf(locale)
    .map((part) => part.type)
    .filter(isNumericField)

  orders.set(locale, order)

  return order
}

/**
 * The hint an empty field shows for a pattern: its tokens in lower case,
 * quotes removed — `MM/dd/yyyy` reads `mm/dd/yyyy`.
 */
export function placeholderOfPattern(pattern: string): string {
  let output = ''
  let index = 0

  while (index < pattern.length) {
    const character = pattern[index] ?? ''

    if (character !== "'") {
      output += character.toLowerCase()
      index += 1
      continue
    }

    if (pattern[index + 1] === "'") {
      output += "'"
      index += 2
      continue
    }

    index += 1

    while (index < pattern.length) {
      if (pattern[index] === "'") {
        if (pattern[index + 1] === "'") {
          output += "'"
          index += 2
          continue
        }

        index += 1
        break
      }

      output += pattern[index]
      index += 1
    }
  }

  return output
}

/** The locale's digits mapped back to 0–9 (٠١٢ → 012). */
function digitMapOf(locale: string): Map<string, string> {
  const cached = digitMaps.get(locale)

  if (cached) {
    return cached
  }

  const formatter = new Intl.NumberFormat(locale, { useGrouping: false })
  const map = new Map<string, string>()

  for (let digit = 0; digit < 10; digit += 1) {
    map.set(formatter.format(digit), String(digit))
  }

  digitMaps.set(locale, map)

  return map
}

/**
 * Reads a numeric date written in the locale's order — what
 * `numericDatePatternOf` prints — back into a local midnight. Separators are
 * not checked, only the order of the three numbers; an impossible date
 * (31/02) is `null`, never rolled into the next month.
 */
export function parseNumericDate(text: string, locale: string): Date | null {
  const digits = digitMapOf(locale)
  const ascii = Array.from(
    text,
    (character) => digits.get(character) ?? character,
  ).join('')
  const groups = ascii.match(/\d+/g)

  if (groups?.length !== 3) {
    return null
  }

  const order = numericDateOrderOf(locale)
  const fields: Record<NumericField, number> = { day: 0, month: 0, year: 0 }

  order.forEach((field, position) => {
    fields[field] = Number(groups[position])
  })

  const date = new Date(2000, 0, 1)
  date.setFullYear(fields.year, fields.month - 1, fields.day)
  date.setHours(0, 0, 0, 0)

  const matches =
    date.getFullYear() === fields.year &&
    date.getMonth() === fields.month - 1 &&
    date.getDate() === fields.day

  return matches ? date : null
}
