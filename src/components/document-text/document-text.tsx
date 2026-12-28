import {
  DEFAULT_FALLBACK,
  FormatterText,
} from '@/components/formatter-text/formatter-text'
import { useTuryMessages } from '@/components/tury-messages-provider'

import type { DocumentTextProps } from './document-text.types'
import {
  documentDigits,
  documentKind,
  documentRaw,
  formatDocument,
  isCompleteDocument,
} from './document-text.utils'

export function DocumentText(properties: DocumentTextProps) {
  const labels = useTuryMessages()
  const digits = documentDigits(properties.value)
  const kind = documentKind(digits, properties.value, properties.variant)

  /**
   * A redacted value is passed through untouched. Its digit positions no longer
   * line up with the pattern, so formatting it would move the digits the server
   * chose to leave visible into slots they were never in.
   */
  let number = digits

  if (properties.privacy) {
    number = documentRaw(properties.value)
  } else if (kind) {
    const complete = isCompleteDocument(digits, kind)

    if (complete) {
      number = formatDocument(digits, kind)
    }
  }

  const prefix =
    properties.showType && kind ? `${labels.documentText[kind]} ` : ''

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': properties.variant ?? 'any',
      }}
      testId="document-text"
      text={
        number
          ? `${prefix}${number}`
          : (properties.fallback ?? DEFAULT_FALLBACK)
      }
    />
  )
}
