import { tv } from 'tailwind-variants'
import { Button } from '@/components/button'
import { EmptyState } from '@/components/empty-state'
import { LoadingOverlay } from '@/components/loading-overlay'
import { Skeleton } from '@/components/skeleton'
import { useTuryMessages } from '@/components/tury-messages-provider'
import { Unavailable } from '@/components/unavailable'
import { AlertCircle, Inbox, Search } from '@/internal/icons'
import { spokenOr } from '@/support/utils'

import type { LoadedProps } from './loaded.types'

const DEFAULT_LOADING_ROWS = 3

export const styles = tv({
  slots: {
    loading: 'flex w-full min-w-0 loaded-loading flex-col gap-2',
    loadingRow: 'loaded-loading-row',
    root: 'relative w-full min-w-0 loaded',
    state: 'w-full min-w-0 loaded-state',
  },
})

export function Loaded<T>({
  children,
  deniedSection,
  emptySection,
  errorSection,
  loadingRows = DEFAULT_LOADING_ROWS,
  loadingSection,
  notFoundAction,
  notFoundSection,
  outcome,
  size = 'md',
}: LoadedProps<T>) {
  const labels = useTuryMessages()
  const { loading, loadingRow, root, state } = styles()

  if (outcome.status === 'pending') {
    return (
      <div className={root()} data-size={size} data-testid="loaded-pending">
        {loadingSection ?? (
          <div className={loading()}>
            {Array.from(
              {
                length: loadingRows,
              },
              (_, index) => (
                <div className={loadingRow()} key={`loaded-loading-${index}`}>
                  <Skeleton height="xl" />
                </div>
              ),
            )}
          </div>
        )}
      </div>
    )
  }

  if (outcome.status === 'denied') {
    return (
      <div className={state()} data-size={size} data-testid="loaded-denied">
        {deniedSection ?? (
          <Unavailable reason={outcome.reason} size={size} variant="plain" />
        )}
      </div>
    )
  }

  if (outcome.status === 'not_found') {
    return (
      <div className={state()} data-size={size} data-testid="loaded-not-found">
        {/* No retry: the record does not exist, so asking again finds
            nothing again — the way out is back to the collection. */}
        {notFoundSection ?? (
          <EmptyState
            action={notFoundAction}
            description={spokenOr(outcome.reason, labels.notFound.reason)}
            icon={<Search />}
            size={size}
            title={labels.notFound.title}
          />
        )}
      </div>
    )
  }

  if (outcome.status === 'error') {
    return (
      <div className={state()} data-size={size} data-testid="loaded-error">
        {errorSection ?? (
          <EmptyState
            action={
              <Button
                size="md"
                onClick={outcome.retry}
                type="button"
                variant="outline"
              >
                {labels.common.retry}
              </Button>
            }
            description={labels.list.errorDescription}
            icon={<AlertCircle />}
            size={size}
            title={labels.list.error}
          />
        )}
      </div>
    )
  }

  if (outcome.status === 'empty') {
    return (
      <div className={state()} data-size={size} data-testid="loaded-empty">
        {/* Every state a card of the same shape — icon, what happened, what
            to do — so switching between them moves nothing but the words. */}
        {emptySection ?? (
          <EmptyState
            description={labels.list.emptyDescription}
            icon={<Inbox />}
            size={size}
            title={labels.list.empty}
          />
        )}
      </div>
    )
  }

  return (
    <div
      aria-busy={outcome.refreshing ? true : undefined}
      className={root()}
      data-size={size}
      data-testid="loaded-content"
    >
      {children(outcome.data)}
      <LoadingOverlay visible={outcome.refreshing} />
    </div>
  )
}
