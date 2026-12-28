import { useContext } from 'react'

import { TuryMessagesContext } from './tury-messages-provider.context'
import type { TuryMessages } from './tury-messages-provider.types'

export function useTuryMessages(): TuryMessages {
  return useContext(TuryMessagesContext)
}
