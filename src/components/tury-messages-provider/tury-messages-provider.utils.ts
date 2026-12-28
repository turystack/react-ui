import { defaultMessages } from './tury-messages-provider.data'
import type {
  PartialTuryMessages,
  TuryMessages,
} from './tury-messages-provider.types'

export function mergeMessages(
  overrides: PartialTuryMessages | undefined,
): TuryMessages {
  if (!overrides) {
    return defaultMessages
  }

  const merged: Record<string, unknown> = {}
  for (const [group, strings] of Object.entries(defaultMessages)) {
    merged[group] = {
      ...strings,
      ...overrides[group as keyof TuryMessages],
    }
  }
  return merged as TuryMessages
}
