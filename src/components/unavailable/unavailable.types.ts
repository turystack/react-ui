/**
 * Unavailable
 *
 * The reason card of a surface the reader may not see (UST-9, ARC-ERR-9).
 *
 * Behavior:
 * - Icon, title, the reason and, when the product has one, the path that
 *   unlocks it — in the empty state's shape, so switching from a read's other
 *   states moves nothing but the words
 * - Not the error card: there is no retry, because retrying a refusal changes
 *   nothing. Not the empty card either: "nothing here" and "you may not see
 *   what is here" are different facts
 * - One card for every cause — a permission the session lacks, a plan that
 *   does not include the feature, a closed period, a rule the entity's
 *   verdict states — which is why it is not named `PermissionDenied`
 * - `reason` is translated text: the dictionary's sentence for a catalogue
 *   code (`errorText(error)`, `reasonOf(entity.can.verb)`), never the code;
 *   missing or blank, it reads the `unavailable.reason` label — the card is
 *   never drawn without a reason
 * - `title` defaults to the `unavailable.title` label; the icon to a lock
 * - `variant` is the edge: `outlined` (default) draws the dashed box of a
 *   region the reader cannot see; `plain` none, for a card that sits inside a
 *   surface which already has an edge — a table body, a list, a popup
 * - It is what `Table`, `List`, `Select` and `Loaded` render on a denied read
 *   when no `deniedSection` replaces it
 *
 * Implementation:
 * - Composes EmptyState; its own root carries the axes, because EmptyState's
 *   root already publishes a `data-size` of its own
 * - <Unavailable reason={errorText(error)} />
 * - <Unavailable action={<Button onClick={compare}>Compare contracts</Button>}
 *     reason={reasonOf(report.can.read)} title="Usage reports" />
 * - <Protected fallback={<Unavailable reason={t('reports.denied')} />} … />
 * - <Table deniedSection={<Unavailable action={…} reason={outcome.reason} size="sm" variant="plain" />} … />
 *
 * Dependencies: EmptyState component
 */

import type { ReactNode } from 'react'

import type { EmptyStateHeadingLevel } from '@/components/empty-state'

export type UnavailableSize = 'sm' | 'md' | 'lg'

export type UnavailableVariant = 'outlined' | 'plain'

export type UnavailableProps = {
  action?: ReactNode // the path that unlocks it: request access, compare plans
  headingLevel?: EmptyStateHeadingLevel // title as a heading when the card is the region; default a paragraph
  icon?: ReactNode // node slot; default a lock
  reason?: string // translated why, never the code; blank → default label
  size?: UnavailableSize // how much room it takes; default md
  title?: string // what is unavailable; default the unavailable.title label
  variant?: UnavailableVariant // outlined draws the dashed edge, plain none; default outlined
}
