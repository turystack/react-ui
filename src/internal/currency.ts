import type { Currency } from '@/components/currency-input/currency-input.types'

/**
 * One description of a currency for the whole package: its ISO code.
 *
 * `CurrencyInput` and `MoneyText` both read it. Everything else about how an
 * amount is written — the symbol, where it sits, the grouping and decimal
 * marks — is the app's locale's, not the currency's: an en-GB app selling in
 * reais writes R$4,899.00, a Brazilian one R$ 4.899,00. The currency changes
 * the symbol only. So that part is derived from `Intl` by `currencyFormatOf`,
 * never stored here, and the field and the table beside it cannot drift.
 */
export type CurrencyConfig = {
  label: string
}

export const CURRENCY_CONFIGS: Record<Currency, CurrencyConfig> = {
  brl: {
    label: 'BRL',
  },
  eur: {
    label: 'EUR',
  },
  usd: {
    label: 'USD',
  },
}

/** How one locale writes amounts of one currency, as `Intl` writes them. */
export type CurrencyFormat = {
  locale: string
  radix: string
  symbol: string
  symbolPosition: 'start' | 'end'
  thousandsSeparator: string
}

const SAMPLE_AMOUNT = 1_234_567.89

const formats = new Map<string, CurrencyFormat>()

/**
 * Cached per locale and currency, so a caller comparing two formats by
 * identity sees a change only when one of the two actually changed.
 */
export function currencyFormatOf(
  locale: string,
  currency: Currency,
): CurrencyFormat {
  const key = `${locale}|${currency}`
  const cached = formats.get(key)

  if (cached) {
    return cached
  }

  const parts = new Intl.NumberFormat(locale, {
    currency: CURRENCY_CONFIGS[currency].label,
    style: 'currency',
  }).formatToParts(SAMPLE_AMOUNT)

  const partValue = (type: Intl.NumberFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  const symbolIndex = parts.findIndex((part) => part.type === 'currency')
  const integerIndex = parts.findIndex((part) => part.type === 'integer')

  const format: CurrencyFormat = {
    locale,
    radix: partValue('decimal') || '.',
    symbol: partValue('currency'),
    symbolPosition: symbolIndex > integerIndex ? 'end' : 'start',
    thousandsSeparator: partValue('group'),
  }

  formats.set(key, format)

  return format
}
