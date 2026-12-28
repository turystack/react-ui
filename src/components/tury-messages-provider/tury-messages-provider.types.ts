import type {
  ComponentMessages,
  PartialComponentMessages,
} from '@turystack/react-i18n'
import type { PropsWithChildren } from 'react'

/**
 * The contract lives in `@turystack/react-i18n`, not here.
 *
 * The package that owns the translated words owns the type that describes
 * them, so a message and its translations change in one place and never drift
 * apart. `TuryMessages` is this package's name for react-i18n's
 * `ComponentMessages`.
 */
export type TuryMessages = ComponentMessages

export type PartialTuryMessages = PartialComponentMessages

export type TuryMessagesProviderProps = PropsWithChildren<{
  messages?: PartialTuryMessages
}>
