import { renderToStaticMarkup } from 'react-dom/server'

import { COLOR_SCHEME_STORAGE_KEY } from '@/components/color-scheme-provider/color-scheme-provider.constants'
import { SIDEBAR_COOKIE_NAME } from '@/components/layout/sidebar/sidebar.constants'

import { LayoutSkeleton } from './layout-skeleton'
import type { LayoutSkeletonLayout } from './layout-skeleton.types'

/** Something the page can tell before any script of the app runs. */
export type LayoutSkeletonCondition =
  | {
      is?: string // the value kept there; without it, any value will do
      storage: string // a key of localStorage
    }
  | {
      is: string
      search: string // a parameter of the address
    }

export type LayoutSkeletonFrame = {
  layout: LayoutSkeletonLayout
  when?: LayoutSkeletonCondition // the first frame whose condition holds is drawn; without one, it always does
}

export type LayoutSkeletonOptions = {
  frames: LayoutSkeletonFrame[]
  rootId: string // the id of the element the app renders into
  onlyWhen?: LayoutSkeletonCondition // draws nothing otherwise, e.g. for who is about to be sent to sign in
}

type StaticSkeleton = {
  html: string // goes right before the element the app renders into
  script: string // goes right after that element, inline: it runs before the first paint
}

// Over the app, not inside its root: React empties the root on its first
// commit, before there is a page to draw, and the screen would go blank there.
const COVER =
  'layout-skeleton-cover fixed inset-0 z-50 overflow-hidden bg-background'

/**
 * Runs in the page, on its own: it is turned into text, so it may use nothing
 * from this file. It shows the frame that applies, in the person's colour
 * scheme and with the rail as they left it, and takes it away as soon as the
 * app draws its own shell, or anything there is to read (a failure, say).
 */
function showFrame(
  rootId: string,
  frames: (LayoutSkeletonCondition | null)[],
  onlyWhen: LayoutSkeletonCondition | null,
  schemeKey: string,
  sidebarCookie: string,
): void {
  function holds(condition: LayoutSkeletonCondition | null): boolean {
    if (condition === null) {
      return true
    }

    const found =
      'storage' in condition
        ? localStorage.getItem(condition.storage)
        : new URLSearchParams(location.search).get(condition.search)

    return condition.is === undefined ? found !== null : found === condition.is
  }

  try {
    const chosen = localStorage.getItem(schemeKey)
    const scheme =
      chosen === 'dark' || chosen === 'light'
        ? chosen
        : matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'

    document.documentElement.classList.add(scheme)

    const shown = holds(onlyWhen)
      ? document.querySelector(
          `[data-skeleton-frame="${frames.findIndex(holds)}"]`,
        )
      : null

    const root = document.getElementById(rootId)

    if (shown === null || root === null) {
      return
    }

    if (document.cookie.includes(`${sidebarCookie}=false`)) {
      const rail = shown.querySelector('[data-state="expanded"]')

      rail?.setAttribute('data-state', 'collapsed')
      rail?.setAttribute('data-collapsible', 'hover')
      rail?.setAttribute('data-expanded', 'false')
      rail?.setAttribute('data-pinned', 'false')
      rail
        ?.querySelector('[data-sidebar="sidebar"]')
        ?.setAttribute('data-collapsible', 'icon')
    }

    shown.removeAttribute('hidden')

    const drawing = new MutationObserver(() => {
      if (root.querySelector('.layout-root') || root.textContent?.trim()) {
        drawing.disconnect()
        shown.remove()
      }
    })

    drawing.observe(root, {
      childList: true,
      subtree: true,
    })
  } catch {
    // Without storage the page opens blank, as it does without an outline.
  }
}

/**
 * The outline as text, for a build to write into `index.html`: it is on screen
 * with the stylesheet, seconds before the app's scripts on a weak connection.
 */
export function renderLayoutSkeleton({
  frames,
  onlyWhen,
  rootId,
}: LayoutSkeletonOptions): StaticSkeleton {
  const values = [
    rootId,
    frames.map(({ when }) => when ?? null),
    onlyWhen ?? null,
    COLOR_SCHEME_STORAGE_KEY,
    SIDEBAR_COOKIE_NAME,
  ]
    // `<` would let a value close the script it is written into.
    .map((value) => JSON.stringify(value).replaceAll('<', '\\u003c'))
    .join(',')

  return {
    html: frames
      .map(({ layout }, index) =>
        renderToStaticMarkup(
          <div className={COVER} data-skeleton-frame={index} hidden>
            <LayoutSkeleton layout={layout} />
          </div>,
        ),
      )
      .join(''),
    script: `(${showFrame.toString()})(${values})`,
  }
}
