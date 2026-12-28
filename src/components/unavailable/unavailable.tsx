import { EmptyState } from '@/components/empty-state'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Lock } from '@/internal/icons'
import { axes } from '@/support/utils'

import { EDGE, styles } from './unavailable.styles'

import type { UnavailableProps } from './unavailable.types'

/**
 * A surface the reader may not see, said in place of its content.
 *
 * The empty state's shape with a lock and no retry: what makes it a refusal
 * rather than an absence is the words, so the card itself is EmptyState's —
 * and it is never drawn without them: a missing or blank reason reads the
 * `unavailable.reason` label.
 */
function Unavailable({
  action,
  headingLevel,
  icon,
  reason,
  size = 'md',
  title,
  variant = 'outlined',
}: UnavailableProps) {
  const labels = useTuryMessages()
  const { root } = styles({
    size,
    variant,
  })
  const trimmedReason = reason?.trim()
  const description = trimmedReason ? reason : labels.unavailable.reason

  return (
    <div
      className={root()}
      {...axes(styles, {
        size,
        variant,
      })}
      data-testid="unavailable"
    >
      <EmptyState
        action={action}
        bordered={EDGE[variant]}
        description={description}
        headingLevel={headingLevel}
        icon={icon ?? <Lock />}
        size={size}
        title={title ?? labels.unavailable.title}
      />
    </div>
  )
}

export { Unavailable }
