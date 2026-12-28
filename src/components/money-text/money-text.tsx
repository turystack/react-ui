import { useFormat } from '@/components/format-provider'
import {
  DEFAULT_FALLBACK,
  FormatterText,
  type FormatterTone,
  RANGE_SEPARATOR,
} from '@/components/formatter-text/formatter-text'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { CURRENCY_CONFIGS } from '@/internal/currency'

import type {
  MoneyTextProps,
  MoneyTextRangeProps,
  MoneyTextSingleProps,
} from './money-text.types'

const CENTS_IN_UNIT = 100

type MoneyResolution = {
  fractionDigits?: number
  hideSymbol?: boolean
  locale: string
  props: MoneyTextProps
}

function optionsOf(resolution: MoneyResolution): Intl.NumberFormatOptions {
  const { props: properties } = resolution
  const currency =
    CURRENCY_CONFIGS[properties.currency ?? 'usd'] ?? CURRENCY_CONFIGS.usd
  const variant = properties.variant ?? 'standard'
  const compact = variant === 'compact'
  const digits = resolution.fractionDigits ?? (compact ? 1 : 2)

  return {
    currency: currency.label,
    currencyDisplay: variant === 'code' ? 'code' : 'symbol',
    currencySign: variant === 'accounting' ? 'accounting' : 'standard',
    maximumFractionDigits: digits,
    minimumFractionDigits: compact ? 0 : digits,
    notation: compact ? 'compact' : 'standard',
    signDisplay: properties.signDisplay ?? 'auto',
    style: resolution.hideSymbol ? 'decimal' : 'currency',
  }
}

function formatMoney(
  cents: number | null | undefined,
  resolution: MoneyResolution,
): string | undefined {
  if (cents === null || cents === undefined) {
    return undefined
  }

  const finite = Number.isFinite(cents)

  if (!finite) {
    return undefined
  }

  return new Intl.NumberFormat(resolution.locale, optionsOf(resolution)).format(
    cents / CENTS_IN_UNIT,
  )
}

/**
 * The sign decides the colour only when nobody named one. A named tone wins
 * over the sign — a discount is a negative line the reader should see as good
 * news — and `neutral` paints nothing even when `colored` is set.
 */
function toneOf(
  cents: number | null | undefined,
  properties: Pick<MoneyTextProps, 'colored' | 'tone'>,
): FormatterTone | undefined {
  const tone = properties.tone ?? (properties.colored ? 'auto' : 'neutral')

  if (tone === 'positive' || tone === 'negative') {
    return tone
  }

  if (tone === 'neutral' || !cents) {
    return undefined
  }

  return cents > 0 ? 'positive' : 'negative'
}

function useResolution(properties: MoneyTextProps): MoneyResolution {
  const values = useFormat()

  return {
    fractionDigits: properties.fractionDigits,
    hideSymbol: properties.hideSymbol,
    locale: properties.locale ?? values.locale,
    props: {
      ...properties,
      currency: properties.currency ?? values.currency,
    },
  }
}

function MoneyTextSingle(properties: MoneyTextSingleProps) {
  const resolution = useResolution(properties)
  const text = formatMoney(properties.value, resolution)
  // FormatterText publishes the resolved tone as the root's data-tone, so a
  // discount named positive is themed as the credit it reads as.
  const tone = toneOf(properties.value, properties)

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': properties.variant ?? 'standard',
      }}
      testId="money-text"
      text={text ?? properties.fallback ?? DEFAULT_FALLBACK}
      tone={tone}
    />
  )
}

function MoneyTextRange(properties: MoneyTextRangeProps) {
  const resolution = useResolution(properties)
  const labels = useTuryMessages()
  const from = formatMoney(properties.value?.from, resolution)
  const to = formatMoney(properties.value?.to, resolution)
  // A range has no one sign, so only a named tone colours it.
  const tone = toneOf(undefined, properties)

  const text = from
    ? to
      ? `${from}${RANGE_SEPARATOR}${to}`
      : labels.common.from(from)
    : to
      ? labels.common.upTo(to)
      : (properties.fallback ?? DEFAULT_FALLBACK)

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': properties.variant ?? 'standard',
      }}
      testId="money-text"
      text={text}
      tone={tone}
    />
  )
}

export function MoneyText(properties: MoneyTextProps) {
  if (properties.mode === 'range') {
    return <MoneyTextRange {...properties} />
  }

  return <MoneyTextSingle {...properties} />
}
