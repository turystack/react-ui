import {
  formatPhoneNumber,
  formatPhoneNumberIntl,
  parsePhoneNumber,
} from 'react-phone-number-input'

import { Button } from '@/components/button'
import { useFormat } from '@/components/format-provider'
import {
  DEFAULT_FALLBACK,
  FormatterText,
} from '@/components/formatter-text/formatter-text'
import { getPhoneInputValue } from '@/components/phone-input/phone-input.utils'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { WhatsApp } from '@/internal/icons'

import type { PhoneTextProps, PhoneTextVariant } from './phone-text.types'

function toE164(value: PhoneTextProps['value']): string {
  if (typeof value === 'string') {
    return value.trim()
  }

  return getPhoneInputValue(value) ?? ''
}

/** The value exactly as it arrived, mask and all. */
function raw(value: PhoneTextProps['value']): string {
  if (value === null || value === undefined) {
    return ''
  }

  return typeof value === 'string' ? value.trim() : (value.number ?? '')
}

/** A number from another country, written locally, would read as one of the app's own. */
function isForeign(e164: string, home: string | undefined): boolean {
  const country = parsePhoneNumber(e164)?.country

  return home !== undefined && country !== undefined && country !== home
}

function shape(
  e164: string,
  variant: PhoneTextVariant,
  home: string | undefined,
): string {
  if (variant === 'e164') {
    return e164
  }

  const formatted =
    variant === 'international' || isForeign(e164, home)
      ? formatPhoneNumberIntl(e164)
      : formatPhoneNumber(e164)

  return formatted || e164
}

export function PhoneText(properties: PhoneTextProps) {
  const labels = useTuryMessages()
  const { country } = useFormat()
  const e164 = toE164(properties.value)
  const variant = properties.variant ?? 'national'
  const published = {
    'data-variant': variant,
  }

  /**
   * A redacted number is passed through untouched: the parser would reject it,
   * and there is nothing to shape when most of the digits are gone.
   */
  const readable = properties.privacy
    ? raw(properties.value)
    : shape(e164, variant, country)

  /** A link would have to carry digits a redacted value no longer has. */
  const hasNumber = Boolean(e164)
  const linkable = !properties.privacy && hasNumber
  const digits = e164.replace(/\D/g, '')

  if (!readable) {
    return (
      <FormatterText
        {...properties}
        published={published}
        testId="phone-text"
        text={properties.fallback ?? DEFAULT_FALLBACK}
      />
    )
  }

  return (
    <FormatterText
      {...properties}
      published={published}
      rightSection={
        properties.whatsapp && linkable ? (
          <Button
            ariaLabel={labels.phoneText.whatsapp}
            asChild
            data-testid="phone-text-whatsapp"
            size="icon-xs"
            variant="ghost"
          >
            <a
              href={`https://wa.me/${digits}`}
              rel="noreferrer"
              target="_blank"
            >
              <WhatsApp />
            </a>
          </Button>
        ) : undefined
      }
      testId="phone-text"
      text={readable}
    >
      {properties.callable && linkable ? (
        <a
          aria-label={labels.phoneText.call}
          className="phone-text-call-link underline underline-offset-2"
          href={`tel:${e164}`}
        >
          {readable}
        </a>
      ) : undefined}
    </FormatterText>
  )
}
