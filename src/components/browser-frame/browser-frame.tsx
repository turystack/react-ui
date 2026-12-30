import type { PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'

import type { BrowserFrameProps } from './browser-frame.types'

export const styles = tv({
  slots: {
    address:
      'browser-frame-address ml-2 min-w-0 truncate font-mono text-muted-foreground text-xs',
    bar: 'browser-frame-bar flex items-center gap-1.5 border-border border-b px-3.5 py-2.5',
    button:
      'browser-frame-button size-2.5 shrink-0 rounded-full bg-foreground/15',
    content: 'browser-frame-content overflow-hidden',
    root: 'browser-frame-root w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-2xl [--surface:var(--card)]',
  },
})

const BUTTONS = ['close', 'minimize', 'zoom'] as const

/** A browser window drawn around a web page, to show it inside another one. */
export function BrowserFrame({
  address,
  ariaLabel,
  children,
}: PropsWithChildren<BrowserFrameProps>) {
  const slots = styles()

  return (
    <section
      aria-label={ariaLabel}
      className={slots.root()}
      data-testid="browser-frame-root"
    >
      <div aria-hidden="true" className={slots.bar()}>
        {BUTTONS.map((button) => (
          <span className={slots.button()} key={button} />
        ))}
        {address ? <span className={slots.address()}>{address}</span> : null}
      </div>
      <div className={slots.content()}>{children}</div>
    </section>
  )
}
