/**
 * NotificationAlertCard
 *
 * An open alert, as a card: something is waiting on the reader, and the card
 * says what, where it came from, since when, and takes them to resolve it.
 *
 * Behavior:
 * - A tile with the level's icon (or `icon`), the title, a line with the
 *   `source` and how long ago it opened (`at`, read relative to now and kept
 *   live), the description, and the action at the end of the footer
 * - The action is required: every alert leads somewhere. `action.href` makes
 *   it a link that follows the app's router; `action.onClick` a button
 * - `onClose` shows the close button on the corner. Closing is the app's: usually it hides the alert on this
 *   device, it never resolves it
 * - `level` tints the tile: info the primary, warning the warning, critical
 *   the destructive token
 *
 * Implementation:
 * - tailwind-variants slots; Button for the controls; the notifications'
 *   relative time
 * - <NotificationAlertCard
 *     action={{ label: 'See gear', onClick: open }}
 *     at={since}
 *     description="Renew the coverage or take the gear out of storage."
 *     level="warning"
 *     onClose={hide}
 *     source="Storage"
 *     title="Stored gear without coverage"
 *   />
 *
 * Dependencies: Button, @turystack/react-icons, TuryMessagesProvider,
 * FormatProvider
 */
import type { ReactNode } from 'react'

export type NotificationAlertCardLevel = 'info' | 'warning' | 'critical'

export type NotificationAlertCardAction = {
  href?: string // a link to where the alert is resolved
  label: string // what the action does
  onClick?: () => void // runs it; with href, after the router's click
}

export type NotificationAlertCardProps = {
  action: NotificationAlertCardAction // where it is resolved; every alert has one
  at?: Date // since when it is open; read relative to now
  description: ReactNode // what it means and what resolves it
  icon?: ReactNode // replaces the level's icon in the tile
  level?: NotificationAlertCardLevel // the tile's tone; default warning
  onClose?: () => void // shows the close controls; the app decides what closing means
  source?: string // where it came from, before the time
  title: ReactNode // what is waiting
}
