import { type MouseEvent, type MouseEventHandler, useContext } from 'react'

import { NavigationContext } from './navigation-provider.context'

/**
 * A path on this origin: `/people/42`, `/?tab=a`. A protocol-relative
 * `//host`, an absolute URL, `mailto:`/`tel:` and a `#fragment` are not.
 */
export function isInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//')
}

/**
 * Whether the browser should keep this click: anything but a plain primary
 * click, or a link that asks for another browsing context or a download.
 */
function keepsNativeBehaviour(event: MouseEvent<HTMLAnchorElement>): boolean {
  if (event.defaultPrevented) {
    return true
  }

  if (event.button !== 0) {
    return true
  }

  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return true
  }

  const anchor = event.currentTarget
  const target = anchor.getAttribute('target')

  if (target !== null && target !== '' && target !== '_self') {
    return true
  }

  return anchor.hasAttribute('download')
}

/**
 * The click handler of a link the library renders: the caller's own onClick
 * first, then — on a plain click on an internal href — the app's router in
 * place of a document load.
 */
export function useLinkClick(
  href: string | undefined,
  onClick?: MouseEventHandler<HTMLAnchorElement>,
): MouseEventHandler<HTMLAnchorElement> | undefined {
  const { isInternal = isInternalHref, navigate } =
    useContext(NavigationContext)

  if (href === undefined || navigate === undefined) {
    return onClick
  }

  return (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)

    if (keepsNativeBehaviour(event) || !isInternal(href)) {
      return
    }

    event.preventDefault()
    navigate(href)
  }
}
