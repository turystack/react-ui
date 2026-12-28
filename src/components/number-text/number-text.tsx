import { useFormat } from '@/components/format-provider'
import {
  DEFAULT_FALLBACK,
  FormatterText,
  type FormatterTone,
} from '@/components/formatter-text/formatter-text'

import type { NumberTextProps } from './number-text.types'

function optionsOf(properties: NumberTextProps): Intl.NumberFormatOptions {
  const variant = properties.variant ?? 'decimal'
  const compact = variant === 'compact'
  const digits = properties.fractionDigits

  return {
    maximumFractionDigits: digits ?? (compact ? 1 : undefined),
    minimumFractionDigits: digits,
    notation: compact ? 'compact' : 'standard',
    signDisplay: properties.signDisplay ?? 'auto',
    style: variant === 'percent' ? 'percent' : 'decimal',
  }
}

function toneOf(properties: NumberTextProps): FormatterTone | undefined {
  if (!properties.colored || !properties.value) {
    return undefined
  }

  return properties.value > 0 ? 'positive' : 'negative'
}

export function NumberText(properties: NumberTextProps) {
  const values = useFormat()
  const locale = properties.locale ?? values.locale
  let readable = false

  if (properties.value !== null && properties.value !== undefined) {
    readable = Number.isFinite(properties.value)
  }
  const formatted = readable
    ? new Intl.NumberFormat(locale, optionsOf(properties)).format(
        properties.value as number,
      )
    : undefined
  const text = formatted
    ? properties.unit
      ? `${formatted} ${properties.unit}`
      : formatted
    : (properties.fallback ?? DEFAULT_FALLBACK)

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': properties.variant ?? 'decimal',
      }}
      testId="number-text"
      text={text}
      tone={toneOf(properties)}
    />
  )
}
