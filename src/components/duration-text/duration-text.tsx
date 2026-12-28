import {
  DEFAULT_FALLBACK,
  FormatterText,
} from '@/components/formatter-text/formatter-text'
import type { TuryMessages } from '@/components/tury-messages-provider'
import { useTuryMessages } from '@/components/tury-messages-provider'

import type { DurationTextProps } from './duration-text.types'
import { clockOf, splitDuration, toSeconds } from './duration-text.utils'

const DEFAULT_MAX_PARTS = 2

type Part = {
  amount: number
  long: string
  short: string
}

function partsOf(
  totalSeconds: number,
  labels: TuryMessages['durationText'],
): Part[] {
  const { days, hours, minutes, seconds } = splitDuration(totalSeconds)

  return [
    {
      amount: days,
      long: days === 1 ? labels.day : labels.days,
      short: labels.dayShort,
    },
    {
      amount: hours,
      long: hours === 1 ? labels.hour : labels.hours,
      short: labels.hourShort,
    },
    {
      amount: minutes,
      long: minutes === 1 ? labels.minute : labels.minutes,
      short: labels.minuteShort,
    },
    {
      amount: seconds,
      long: seconds === 1 ? labels.second : labels.seconds,
      short: labels.secondShort,
    },
  ]
}

function write(
  totalSeconds: number,
  maxParts: number,
  long: boolean,
  labels: TuryMessages['durationText'],
): string {
  const parts = partsOf(totalSeconds, labels)
  const firstMeaningful = parts.findIndex((part) => part.amount > 0)
  const kept =
    firstMeaningful === -1
      ? parts.slice(-1)
      : parts
          .slice(firstMeaningful, firstMeaningful + maxParts)
          .filter((part, index) => index === 0 || part.amount > 0)
  const sign = totalSeconds < 0 ? '-' : ''

  return `${sign}${kept
    .map((part) =>
      long ? `${part.amount} ${part.long}` : `${part.amount}${part.short}`,
    )
    .join(' ')}`
}

export function DurationText(properties: DurationTextProps) {
  const labels = useTuryMessages()
  let readable = false

  if (properties.value !== null && properties.value !== undefined) {
    readable = Number.isFinite(properties.value)
  }

  if (!readable) {
    return (
      <FormatterText
        {...properties}
        published={{
          'data-variant': properties.variant ?? 'short',
        }}
        testId="duration-text"
        text={properties.fallback ?? DEFAULT_FALLBACK}
      />
    )
  }

  const totalSeconds = toSeconds(
    properties.value as number,
    properties.unit ?? 'seconds',
  )
  const variant = properties.variant ?? 'short'
  const text =
    variant === 'clock'
      ? clockOf(totalSeconds)
      : write(
          totalSeconds,
          properties.maxParts ?? DEFAULT_MAX_PARTS,
          variant === 'long',
          labels.durationText,
        )

  return (
    <FormatterText
      {...properties}
      published={{
        'data-variant': properties.variant ?? 'short',
      }}
      testId="duration-text"
      text={text}
    />
  )
}
