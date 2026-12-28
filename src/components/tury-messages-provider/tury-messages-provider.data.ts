import { componentMessagesEn } from '@turystack/react-i18n'

import type { TuryMessages } from './tury-messages-provider.types'

/**
 * English, and what a component renders with no provider above it.
 *
 * The words now live in `@turystack/react-i18n` alongside their translations,
 * so `pt-BR` and `es` cannot drift from the shape `en` defines.
 */
export const defaultMessages: TuryMessages = componentMessagesEn
