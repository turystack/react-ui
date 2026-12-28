/**
 * ActionImpact
 *
 * The confirmation of an action that may reach more than the record it names
 * (ARC-CON-11). It reads what the action reaches before it lets anyone confirm
 * it, and renders the authority's answer — never a count of its own.
 *
 * Behavior:
 * - `impact` is the outcome of `GET /{resources}/{id}/impact?action=<verb>`,
 *   the same outcome value a Table, a List or Loaded takes (UST-11)
 * - pending: a skeleton where the impact will be, and the confirm button is
 *   inert with the reason that the impact is being read
 * - error: an alert saying the impact could not be read, with a retry; the
 *   confirm button stays visible but inert with that reason (ARC-ERR-9) —
 *   a blind confirmation is worse than none
 * - denied: the same alert carrying the denial's reason, without a retry; a
 *   blank reason reads the `errorBlocked` label
 * - not_found: the record the action names no longer exists — an alert with
 *   the reason (blank → the `notFound.reason` label), no retry, and the
 *   confirm button inert with that reason
 * - empty: the action reaches nothing else, so it is a plain confirmation
 * - success: `blocking` lists what forbids the action and makes confirm inert
 *   with the first blocker as the reason; while `refreshing` the impact on
 *   screen may be stale, so confirm is inert with the pending reason;
 *   `impacted` shows each kind's true
 *   total as a heading, its sampled records in a bounded scroll region, and
 *   `+N more` for what the sample leaves out; `notice` becomes one alert line
 * - Blocked is structural: confirm is offered only on `empty`, or on a settled
 *   `success` with no blocker — never decided by whether a sentence is empty
 * - `reversible: false` (and nothing blocking) turns it into an acknowledged
 *   confirmation: confirm unlocks once the irreversibility statement is ticked
 * - `action` is the verb asked; a read answering another verb is treated as a
 *   failed read (alert, retry, confirm inert)
 * - `kindLabel` and `blockingLabel` translate the API's kinds and catalogue
 *   codes; a blocker left untranslated, or labelled with a blank string,
 *   reads a generic sentence, never its code
 * - Repeated kinds or blocker codes are each painted, never merged
 *
 * Implementation:
 * - Composes Confirm: the impact goes in its `content`, the inert reason in
 *   the confirm button's `disabledReason`, and acknowledge mode for the
 *   irreversible case — Confirm itself knows nothing about impact
 * - Alert for the failure and the notice, Skeleton while pending, List inside
 *   ScrollArea for the samples
 * - Every string it renders on its own comes from the `actionImpact` labels
 * - <ActionImpact impact={outcome} kindLabel={(kind, count) => nouns(kind, count)}
 *     onClose={close} onConfirm={remove} open={opened} title="Delete Ana?"
 *     description="Her access ends now." />
 *
 * Dependencies: Confirm, Alert, Button, List, ScrollArea, Skeleton components,
 * @turystack/react-hooks (DataOutcome)
 */

import type { DataOutcome } from '@turystack/react-hooks'

import type { ButtonProps } from '@/components/button/button.types'

/** One sampled record of an impacted kind. */
export type ActionImpactSample = {
  id: string
  label: string
}

/** Records of one kind the action reaches: the true total plus a sample. */
export type ActionImpactKind = {
  kind: string
  count: number // the true total, never the sample's length
  sample: ActionImpactSample[] // at most 20 records
}

/** Something that forbids the action outright, by catalogue code. */
export type ActionImpactBlocker = {
  code: string // catalogue code, e.g. billing.open_invoice
  count: number
}

/**
 * The impact read, structurally equal to `ActionImpactSchema` in
 * `@turystack/fields` — declared here so react-ui depends on neither zod nor
 * that package.
 */
export type ActionImpactData = {
  action: string
  reversible: boolean
  notice: string | null
  impacted: ActionImpactKind[]
  blocking: ActionImpactBlocker[]
}

export type ActionImpactProps = {
  action?: string // the verb asked, e.g. delete; a read for another verb blocks
  open?: boolean // controlled visibility
  title: string // the question, e.g. "Delete Ana?"
  description: string // one line on what confirming does
  impact: DataOutcome<ActionImpactData> // the five states of the impact read
  kindLabel?: (kind: string, count: number) => string | undefined // noun for a kind; blank → the kind
  blockingLabel?: (code: string, count: number) => string | undefined // blocker sentence; blank → fallback
  confirmText?: string // custom confirm button text
  cancelText?: string // custom cancel button text
  confirmProps?: Omit<ButtonProps, 'disabledReason' | 'loading' | 'onClick'> // confirm button style
  onConfirm?: () => void // fires when confirm is clicked; may return a promise
  onCancel?: () => void // fires when cancel is clicked
  onClose?: () => void // fires when the dialog closes (any method)
}
