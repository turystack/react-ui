import { useMemo } from 'react'

import { TuryMessagesContext } from './tury-messages-provider.context'
import type { TuryMessagesProviderProps } from './tury-messages-provider.types'
import { mergeMessages } from './tury-messages-provider.utils'

export function TuryMessagesProvider({
  children,
  messages,
}: TuryMessagesProviderProps) {
  const value = useMemo(() => mergeMessages(messages), [messages])

  return <TuryMessagesContext value={value}>{children}</TuryMessagesContext>
}
