import { createContext } from 'react'

export type RevealGroupState = {
  step: number // milliseconds between two neighbours
}

export const RevealGroupContext = createContext<RevealGroupState | undefined>(
  undefined,
)
