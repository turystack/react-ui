import type { RevealDelay, RevealSpeed, RevealStagger } from './reveal.types'

export const REVEAL_DELAY_MILLISECONDS: Record<RevealDelay, number> = {
  lg: 400,
  md: 200,
  none: 0,
  sm: 100,
  xl: 600,
}

export const REVEAL_STAGGER_MILLISECONDS: Record<RevealStagger, number> = {
  lg: 150,
  md: 90,
  sm: 60,
}

export const REVEAL_SPEED: Record<RevealSpeed, string> = {
  fast: 'duration-[400ms]',
  normal: 'duration-[800ms]',
  slow: 'duration-[1200ms]',
}

/** What every revealed thing moves, and how. */
export const REVEAL_TRANSITION =
  'transition-[opacity,translate,scale,filter] ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:transition-none'

/** Held back only for who has scripts, accepts motion and reads on a screen. */
export const REVEAL_HELD = [
  'opacity-0 motion-reduce:opacity-100 noscript:opacity-100 print:opacity-100',
  'motion-reduce:translate-none noscript:translate-none print:translate-none',
  'motion-reduce:scale-none noscript:scale-none print:scale-none',
  'motion-reduce:filter-none noscript:filter-none print:filter-none',
]

/** Before the scripts run: shown anyway when they do not come. */
export const REVEAL_FAILSAFE =
  'animate-[reveal-failsafe_1ms_linear_4s_forwards]'
