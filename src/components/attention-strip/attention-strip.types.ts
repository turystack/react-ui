/**
 * AttentionStrip
 *
 * "Needs your attention": the short list of facts a surface is waiting on its
 * reader for — orders awaiting payment, stock running out, a payout account
 * not connected — each a number, what it counts and what to do about it.
 *
 * Behavior:
 * - Renders nothing when `items` is empty. It never says "all clear": that is
 *   one more line to read, and the strip's absence already says it
 * - Each item reads value, label, action: `value` is the figure ("3"),
 *   `label` what it counts ("orders awaiting payment"), `action` the way to
 *   act on it — a link or a small button the product passes in
 * - `tone` colours the item's value: warning (default) for what is waiting,
 *   danger for what is already wrong, info for what is merely worth knowing.
 *   The figure is text: its colour holds 4.5:1 on its own tint
 * - `title` heads the strip and names its region; missing or blank, it reads
 *   the `attentionStrip.title` label
 * - The figures keep equal-width digits, so a column of them lines up
 * - The product decides what is pending; the strip only lays it out. Each
 *   block of a dashboard still loads inside its own Loaded — the strip is the
 *   success state's content, shown once the counts are known
 *
 * Implementation:
 * - A labelled <section> holding a list, one <li> per fact
 * - The item publishes its tone as data-tone for a theme to reach
 * - <AttentionStrip items={[
 *     { id: 'unpaid', value: 3, label: 'orders awaiting payment',
 *       action: <Button href="/orders?status=unpaid" size="sm" variant="link">Review</Button> },
 *     { id: 'stock', tone: 'danger', value: 2, label: 'products out of stock' },
 *   ]} />
 *
 * Dependencies: labels provider
 */

import type { ReactNode } from 'react'

export type AttentionStripTone = 'warning' | 'danger' | 'info'

export type AttentionStripItem = {
  id: string // stable key of the fact
  value: ReactNode // the figure: "3", "R$ 120"
  label: ReactNode // what the figure counts
  action?: ReactNode // how to act on it: a link or a small button
  tone?: AttentionStripTone // colour of the value; default warning
}

export type AttentionStripProps = {
  items: AttentionStripItem[] // the pending facts; empty renders nothing
  title?: string // heads and names the strip; default a label
}
