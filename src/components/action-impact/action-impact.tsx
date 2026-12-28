import type { DataOutcome } from '@turystack/react-hooks'
import type { ReactNode } from 'react'

import { Alert } from '@/components/alert'
import { Button } from '@/components/button'
import { Confirm } from '@/components/confirm'
import { List } from '@/components/list'
import { ScrollArea } from '@/components/scroll-area'
import { Skeleton } from '@/components/skeleton'
import { useTuryMessages } from '@/components/tury-messages-provider'

import { SAMPLE_VISIBLE, styles } from './action-impact.styles'

import type {
  ActionImpactData,
  ActionImpactKind,
  ActionImpactProps,
  ActionImpactSample,
} from './action-impact.types'

const {
  blocker,
  blockers,
  kind: kindSlot,
  kindCount,
  remainder,
  root,
  section,
  sectionTitle,
  sample: sampleSlot,
} = styles()

function renderSample(item: ActionImpactSample) {
  return <span className={sampleSlot()}>{item.label}</span>
}

/** A sentence only when it says something: empty or blank reads as missing. */
function spoken(text: string | null | undefined): string | undefined {
  if (text == null) {
    return undefined
  }

  const trimmedText = text.trim()

  return trimmedText !== '' ? text : undefined
}

/**
 * The read as this dialog may act on it. A success that answers another verb
 * than the one asked is no answer to this question, so it reads as a failure.
 */
function viewOf(
  impact: DataOutcome<ActionImpactData>,
  action: string | undefined,
): DataOutcome<ActionImpactData> {
  if (
    impact.status === 'success' &&
    action !== undefined &&
    impact.data.action !== action
  ) {
    return {
      error: new Error(
        `impact read for "${impact.data.action}", asked for "${action}"`,
      ),
      retry: impact.retry,
      status: 'error',
    }
  }

  return impact
}

/**
 * Composes Confirm with the impact of the action it asks about.
 *
 * Confirm stays ignorant of impact: what this adds is a `content`, a reason on
 * the confirm button and, for an irreversible action, acknowledge mode. The
 * button stays visible and reachable in every state, because a blocked action
 * that vanishes leaves the reader guessing why (ARC-ERR-9).
 *
 * What blocks is structural — the read's state, a refresh in flight, a
 * blocker in the list — never whether a sentence happens to be non-empty: a
 * blank label from the product or a blank reason from the API falls back to
 * this component's own words, so a blocked confirm always has a reason.
 */
function ActionImpact(properties: ActionImpactProps) {
  const {
    action,
    blockingLabel,
    cancelText,
    confirmProps,
    confirmText,
    description,
    impact,
    kindLabel,
    onCancel,
    onClose,
    onConfirm,
    open,
    title,
  } = properties

  const labels = useTuryMessages()
  const text = labels.actionImpact
  const view = viewOf(impact, action)

  function blockerText(code: string, count: number): string {
    return spoken(blockingLabel?.(code, count)) ?? text.blockerFallback
  }

  function deniedText(reason: string): string {
    return spoken(reason) ?? text.errorBlocked
  }

  function notFoundText(reason: string): string {
    return spoken(reason) ?? labels.notFound.reason
  }

  // The API's list is not trusted to be unique: two entries of one kind or
  // one code are both painted, under keys that cannot collide.
  function renderKind(entry: ActionImpactKind, index: number) {
    const heading = text.kindCount(
      entry.count,
      spoken(kindLabel?.(entry.kind, entry.count)) ?? entry.kind,
    )
    const left = entry.count - entry.sample.length
    const { samples } = styles({
      bounded: entry.sample.length > SAMPLE_VISIBLE,
    })

    return (
      <div
        className={kindSlot()}
        data-kind={entry.kind}
        data-testid="action-impact-kind"
        key={`${index}:${entry.kind}`}
      >
        <p className={kindCount()} data-testid="action-impact-kind-count">
          {heading}
        </p>
        {entry.sample.length > 0 && (
          <div className={samples()} data-testid="action-impact-samples">
            <ScrollArea>
              <List
                ariaLabel={heading}
                gap="none"
                itemKey="id"
                items={entry.sample}
                renderItem={renderSample}
              />
            </ScrollArea>
          </div>
        )}
        {entry.sample.length > 0 && left > 0 && (
          <p className={remainder()} data-testid="action-impact-remainder">
            {text.remainder(left)}
          </p>
        )}
      </div>
    )
  }

  function renderSuccess(data: ActionImpactData, refreshing: boolean) {
    const reached = data.impacted.filter((entry) => entry.count > 0)
    const notice = spoken(data.notice)

    if (
      data.blocking.length === 0 &&
      reached.length === 0 &&
      notice === undefined
    ) {
      return undefined
    }

    return (
      <div
        aria-busy={refreshing || undefined}
        className={root()}
        data-state="success"
        data-testid="action-impact"
      >
        {data.blocking.length > 0 && (
          <div className={section()} data-testid="action-impact-blocking">
            <p className={sectionTitle()}>{text.blockedTitle}</p>
            <div className={blockers()}>
              {data.blocking.map((entry, index) => (
                <p
                  className={blocker()}
                  data-code={entry.code}
                  data-testid="action-impact-blocker"
                  key={`${index}:${entry.code}`}
                >
                  {blockerText(entry.code, entry.count)}
                </p>
              ))}
            </div>
          </div>
        )}
        {reached.length > 0 && (
          <div className={section()} data-testid="action-impact-impacted">
            <p className={sectionTitle()}>{text.impactedTitle}</p>
            {reached.map(renderKind)}
          </div>
        )}
        {notice !== undefined && (
          <Alert variant="info">
            <Alert.Description>{notice}</Alert.Description>
          </Alert>
        )}
      </div>
    )
  }

  function renderContent(): ReactNode {
    switch (view.status) {
      case 'pending':
        return (
          <div
            aria-busy
            className={root()}
            data-state="pending"
            data-testid="action-impact"
          >
            <Skeleton height="xs" width="md" />
            <Skeleton height="xs" />
            <Skeleton height="xs" width="lg" />
          </div>
        )
      case 'denied':
        return (
          <div
            className={root()}
            data-state="denied"
            data-testid="action-impact"
          >
            <Alert variant="warning">
              <Alert.Title>{text.errorTitle}</Alert.Title>
              <Alert.Description>{deniedText(view.reason)}</Alert.Description>
            </Alert>
          </div>
        )
      case 'not_found':
        return (
          <div
            className={root()}
            data-state="not_found"
            data-testid="action-impact"
          >
            <Alert variant="warning">
              <Alert.Title>{labels.notFound.title}</Alert.Title>
              <Alert.Description>{notFoundText(view.reason)}</Alert.Description>
            </Alert>
          </div>
        )
      case 'error':
        return (
          <div
            className={root()}
            data-state="error"
            data-testid="action-impact"
          >
            <Alert variant="destructive">
              <Alert.Title>{text.errorTitle}</Alert.Title>
              <Alert.Action>
                <Button onClick={view.retry} size="sm" variant="outline">
                  {labels.common.retry}
                </Button>
              </Alert.Action>
            </Alert>
          </div>
        )
      case 'empty':
        return undefined
      case 'success':
        return renderSuccess(view.data, view.refreshing)
    }
  }

  // Confirm is offered only by a settled read that forbids nothing: an empty
  // one, or a success with no blocker and no refresh in flight. Every other
  // state names its reason, and every reason is a non-empty sentence.
  function reasonToBlock(): string | undefined {
    switch (view.status) {
      case 'pending':
        return text.pending
      case 'denied':
        return deniedText(view.reason)
      case 'not_found':
        return notFoundText(view.reason)
      case 'error':
        return text.errorBlocked
      case 'empty':
        return undefined
      case 'success': {
        if (view.refreshing) {
          return text.pending
        }

        const first = view.data.blocking[0]

        return first ? blockerText(first.code, first.count) : undefined
      }
    }
  }

  const reason = reasonToBlock()
  // Blocked is `reason !== undefined`, whatever its text. Should the labels in
  // scope blank the sentence itself, the button is plainly disabled: a
  // missing explanation is a lesser failure than a live confirm.
  const blocked = reason !== undefined
  const sentence = spoken(reason)
  const shared = {
    cancelText,
    confirmProps: {
      ...confirmProps,
      disabled: confirmProps?.disabled || (blocked && sentence === undefined),
      disabledReason: sentence,
    },
    confirmText,
    content: renderContent(),
    description,
    onCancel,
    onClose,
    onConfirm,
    open,
    title,
  }

  // Only once nothing blocks: two reasons on one button would be two
  // sentences competing for the same description. Decided by the same
  // structure as the reason, never by the reason's text.
  const acknowledge =
    !blocked &&
    view.status === 'success' &&
    !view.refreshing &&
    view.data.blocking.length === 0 &&
    !view.data.reversible

  if (acknowledge) {
    return (
      <Confirm
        {...shared}
        acknowledgement={text.irreversible}
        mode="acknowledge"
      />
    )
  }

  return <Confirm {...shared} />
}

export { ActionImpact }
