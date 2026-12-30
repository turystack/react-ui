import type { PropsWithChildren } from 'react'
import { tv } from 'tailwind-variants'

import { axes } from '@/support/utils'

import type { PhoneFrameProps, PhoneFrameStatusBar } from './phone-frame.types'

const styles = tv({
  defaultVariants: {
    size: 'md',
    statusBar: 'auto',
  },
  slots: {
    // The camera is a hole in the glass and its lens a spot of blue in it.
    camera: [
      'phone-frame-camera absolute top-[0.75em] left-1/2 z-30 flex h-[1.65em] w-[5.2em] -translate-x-1/2',
      'items-center justify-end rounded-full bg-black pr-[0.45em]',
    ],
    cameraLens: [
      'phone-frame-camera-lens size-[0.85em] rounded-full',
      'bg-[radial-gradient(circle_at_35%_35%,oklch(32%_0.121_262),black_65%)]',
    ],
    content: [
      'phone-frame-content min-h-0 flex-1 overflow-y-auto overscroll-contain',
      '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    ],
    // Everything inside is measured in em of the width the phone was given.
    device:
      'phone-frame-device relative isolate select-none text-[5cqi] leading-[1.4]',
    footer:
      'phone-frame-footer shrink-0 border-border border-t bg-card px-[1.1em] pt-[0.8em]',
    glass:
      'phone-frame-glass rounded-[3.1em] bg-[oklch(16%_0.005_285)] p-[0.5em]',
    homeIndicator:
      'phone-frame-home-indicator mx-auto block h-[0.3em] w-[7.5em] rounded-full bg-foreground/80',
    // Metal, one shade lighter where the light catches it. Fixed on purpose:
    // the phone is an object in the page, not one of its surfaces.
    rim: [
      'phone-frame-rim rounded-[3.3em] p-[0.2em] shadow-2xl',
      'bg-[linear-gradient(135deg,oklch(73%_0.004_260),oklch(44%_0.005_272)_22%,oklch(55%_0.004_268)_50%,oklch(39%_0.005_274)_78%,oklch(67%_0.004_262))]',
    ],
    // The width it stops at is the size; the phone inside is sized from it.
    root: 'phone-frame-root @container mx-auto w-full',
    screen:
      'phone-frame-screen relative flex aspect-[9/19] flex-col overflow-hidden rounded-[2.6em] bg-background text-foreground',
    sideButton: [
      'phone-frame-side-button absolute -z-10 w-[0.35em] rounded-[0.15em]',
      'bg-[linear-gradient(90deg,oklch(40%_0.005_274),oklch(67%_0.004_262),oklch(44%_0.005_272))]',
    ],
    statusBar: [
      'phone-frame-status-bar pointer-events-none absolute inset-x-0 top-0 z-20',
      'flex h-[3.4em] items-center justify-between px-[1.6em] pt-[0.55em]',
    ],
    statusBarIcon: 'phone-frame-status-bar-icon',
    statusBarIcons:
      'phone-frame-status-bar-icons flex items-center gap-[0.35em]',
    statusBarTime:
      'phone-frame-status-bar-time font-semibold text-[0.95em] tracking-tight',
  },
  variants: {
    button: {
      action: {
        sideButton: 'top-[7.2em] -left-[0.16em] h-[1.7em]',
      },
      power: {
        sideButton: 'top-[12em] -right-[0.16em] h-[5em]',
      },
      volumeDown: {
        sideButton: 'top-[14.4em] -left-[0.16em] h-[3.2em]',
      },
      volumeUp: {
        sideButton: 'top-[10.4em] -left-[0.16em] h-[3.2em]',
      },
    },
    floating: {
      false: {
        homeIndicator: 'mt-[0.75em] mb-[0.5em]',
      },
      true: {
        homeIndicator:
          'pointer-events-none absolute bottom-[0.5em] left-1/2 z-20 -translate-x-1/2',
      },
    },
    icon: {
      battery: {
        statusBarIcon: 'h-[0.72em]',
      },
      signal: {
        statusBarIcon: 'h-[0.66em]',
      },
      wifi: {
        statusBarIcon: 'h-[0.7em]',
      },
    },
    size: {
      lg: {
        root: 'max-w-80',
      },
      md: {
        root: 'max-w-68',
      },
      sm: {
        root: 'max-w-60',
      },
    },
    statusBar: {
      auto: {
        statusBar: 'text-foreground',
      },
      dark: {
        statusBar: 'text-[oklch(16%_0.005_285)]',
      },
      light: {
        statusBar: 'text-[oklch(97.5%_0.004_250)]',
      },
      // The shape of a capture, so the picture fills the screen and stops there.
      none: {
        screen: 'aspect-[1206/2622]',
      },
    },
  },
})

const SIDE_BUTTONS = ['action', 'volumeUp', 'volumeDown', 'power'] as const

function StatusBar({ statusBar }: { statusBar: PhoneFrameStatusBar }) {
  const slots = styles({
    statusBar,
  })

  return (
    <div aria-hidden className={slots.statusBar()}>
      <span className={slots.statusBarTime()}>9:41</span>
      <span className={slots.statusBarIcons()}>
        <svg
          aria-hidden="true"
          className={slots.statusBarIcon({
            icon: 'signal',
          })}
          fill="currentColor"
          viewBox="0 0 18 12"
        >
          <rect height="4" rx="1" width="3" y="8" />
          <rect height="6.5" rx="1" width="3" x="5" y="5.5" />
          <rect height="9" rx="1" width="3" x="10" y="3" />
          <rect height="12" rx="1" width="3" x="15" />
        </svg>
        <svg
          aria-hidden="true"
          className={slots.statusBarIcon({
            icon: 'wifi',
          })}
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="2"
          viewBox="0 0 17 12"
        >
          <path d="M1.5 4.2a10 10 0 0 1 14 0" />
          <path d="M4.2 7.1a6 6 0 0 1 8.6 0" />
          <path d="M7.4 9.9a1.6 1.6 0 0 1 2.2 0" />
        </svg>
        <svg
          aria-hidden="true"
          className={slots.statusBarIcon({
            icon: 'battery',
          })}
          fill="none"
          viewBox="0 0 27 13"
        >
          <rect
            height="12"
            opacity="0.45"
            rx="3.6"
            stroke="currentColor"
            width="22"
            x="0.5"
            y="0.5"
          />
          <rect
            fill="currentColor"
            height="9"
            rx="2.2"
            width="19"
            x="2"
            y="2"
          />
          <path
            d="M24.2 4.4v4.2c.9-.3 1.5-1.1 1.5-2.1s-.6-1.8-1.5-2.1z"
            fill="currentColor"
            opacity="0.5"
          />
        </svg>
      </span>
    </div>
  )
}

/**
 * A phone around a screen, to show on the web what someone will see on their
 * phone: the preview beside a form, a feature on a landing page. It draws the
 * object and holds the content; for a real device's behaviour use one.
 */
function PhoneFrame({
  ariaLabel,
  children,
  footer,
  size = 'md',
  statusBar = 'auto',
}: PropsWithChildren<PhoneFrameProps>) {
  const floating = footer === undefined || footer === null || footer === false
  const {
    camera,
    cameraLens,
    content,
    device,
    footer: footerSlot,
    glass,
    homeIndicator,
    rim,
    root,
    screen,
    sideButton,
  } = styles({
    floating,
    size,
    statusBar,
  })
  const isCapture = statusBar === 'none'
  const indicator = <span aria-hidden className={homeIndicator()} />

  return (
    <section
      aria-label={ariaLabel}
      className={root()}
      {...axes(styles, {
        size,
        statusBar,
      })}
      data-testid="phone-frame-root"
    >
      <div className={device()}>
        {SIDE_BUTTONS.map((button) => (
          <span
            aria-hidden
            className={sideButton({
              button,
            })}
            key={button}
          />
        ))}
        <div className={rim()}>
          <div className={glass()}>
            <div className={screen()}>
              {isCapture ? null : <StatusBar statusBar={statusBar} />}
              <span aria-hidden className={camera()}>
                <span className={cameraLens()} />
              </span>
              <div className={content()} data-testid="phone-frame-content">
                {children}
              </div>
              {floating ? (
                isCapture ? null : (
                  indicator
                )
              ) : (
                <div className={footerSlot()} data-testid="phone-frame-footer">
                  {footer}
                  {indicator}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { PhoneFrame }
