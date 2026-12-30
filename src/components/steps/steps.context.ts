import { createContext, useContext } from 'react'

import type { StepsFrom } from './steps.types'

type StepsState = {
  from: StepsFrom
  isDrawn: boolean
  padded: boolean
}

export const StepsContext = createContext<StepsState | undefined>(undefined)

export function useSteps() {
  const context = useContext(StepsContext)

  if (context === undefined) {
    throw new Error('Steps.Item must be used within Steps')
  }

  return context
}
