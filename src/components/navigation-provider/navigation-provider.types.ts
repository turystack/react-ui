/**
 * NavigationProvider
 *
 * Hands every link the library renders to the app's router, so following one
 * is a client navigation instead of a full document load.
 *
 * Behavior:
 * - Every part that renders an href goes through it: Page.Header `back` and
 *   breadcrumbs, Breadcrumb.Link, Button and Card with `href`,
 *   Sidebar.Menu.Sub.Button, NotificationCard and NotificationCenter's
 *   "view all"
 * - A plain left click on an internal href calls `navigate(href)` and cancels
 *   the browser's own navigation; the element stays a real `<a href>`, so it
 *   is announced as a link, can be copied and opened in a new tab
 * - The browser keeps the click when it is not a plain one: ctrl, cmd, shift
 *   or alt held, a middle or right button, `target` other than `_self`, a
 *   `download` attribute, or an `onClick` that called `preventDefault`
 * - Internal means a path on this origin (`/people/42`, `/?tab=a`); `//host`,
 *   `https://…`, `mailto:`, `tel:` and `#section` stay with the browser.
 *   `isInternal` replaces that rule
 * - With no provider, or no `navigate`, every link is a plain anchor
 *
 * Implementation:
 * - Context holding the adapter, read by `useLinkClick`, which every
 *   href-rendering part calls with its href and its own onClick
 * - <NavigationProvider navigate={(href) => router.navigate({ href })}>
 * - TuryProvider takes the same adapter as `navigation`
 *
 * Dependencies: none
 */

import type { PropsWithChildren } from 'react'

export type NavigationAdapter = {
  navigate?: (href: string) => void // the router's client navigation; absent means plain anchors
  isInternal?: (href: string) => boolean // which hrefs the router owns; default: a path on this origin
}

export type NavigationProviderProps = PropsWithChildren<NavigationAdapter>
