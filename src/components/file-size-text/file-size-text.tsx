import { useFormat } from '@/components/format-provider'
import {
  DEFAULT_FALLBACK,
  FormatterText,
} from '@/components/formatter-text/formatter-text'

import type { FileSizeTextProps } from './file-size-text.types'
import { scaleBytes } from './file-size-text.utils'

const DEFAULT_FRACTION_DIGITS = 1

export function FileSizeText(properties: FileSizeTextProps) {
  const values = useFormat()
  const locale = properties.locale ?? values.locale
  let readable = false

  if (properties.value !== null && properties.value !== undefined) {
    readable = Number.isFinite(properties.value)
  }

  if (!readable) {
    return (
      <FormatterText
        {...properties}
        published={{
          'data-variant': properties.variant ?? 'decimal',
        }}
        testId="file-size-text"
        text={properties.fallback ?? DEFAULT_FALLBACK}
      />
    )
  }

  const { amount, unit } = scaleBytes(
    properties.value as number,
    properties.variant ?? 'decimal',
  )
  const digits =
    unit === 'B' ? 0 : (properties.fractionDigits ?? DEFAULT_FRACTION_DIGITS)
  const text = `${new Intl.NumberFormat(locale, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(amount)} ${unit}`

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': properties.variant ?? 'decimal',
      }}
      testId="file-size-text"
      text={text}
    />
  )
}
