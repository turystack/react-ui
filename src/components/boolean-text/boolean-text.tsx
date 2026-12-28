import {
  DEFAULT_FALLBACK,
  FormatterText,
  type FormatterTone,
} from '@/components/formatter-text/formatter-text'
import type { TuryMessages } from '@/components/tury-messages-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Check, X } from '@/internal/icons'

import type { BooleanTextProps, BooleanTextVariant } from './boolean-text.types'

function wordFor(
  value: boolean,
  variant: BooleanTextVariant,
  labels: TuryMessages['booleanText'],
): string {
  if (variant === 'activeInactive') {
    return value ? labels.active : labels.inactive
  }

  if (variant === 'enabledDisabled') {
    return value ? labels.enabled : labels.disabled
  }

  return value ? labels.yes : labels.no
}

function toneOf(
  value: boolean,
  colored: boolean | undefined,
): FormatterTone | undefined {
  if (!colored) {
    return undefined
  }

  return value ? 'positive' : 'negative'
}

export function BooleanText(properties: BooleanTextProps) {
  const labels = useTuryMessages()
  const variant = properties.variant ?? 'yesNo'

  if (properties.value === null || properties.value === undefined) {
    return (
      <FormatterText
        {...properties}
        published={{
          'data-variant': variant,
        }}
        testId="boolean-text"
        text={properties.fallback ?? DEFAULT_FALLBACK}
      />
    )
  }

  const word = wordFor(properties.value, variant, labels.booleanText)

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': variant,
      }}
      testId="boolean-text"
      text={word}
      tone={toneOf(properties.value, properties.colored)}
    >
      {variant === 'check' ? (
        // The value element is an inline span, and an svg is a block box
        // (Tailwind's preflight), so a bare icon would sit at the left of a
        // centred table cell. An inline-flex box around it is an inline box
        // again: it follows the cell's text-align and centres on the line.
        <span className="boolean-text-check inline-flex items-center align-middle">
          {properties.value ? <Check /> : <X />}
          <span className="boolean-text-label sr-only">{word}</span>
        </span>
      ) : undefined}
    </FormatterText>
  )
}
