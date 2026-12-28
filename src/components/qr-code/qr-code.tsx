import { type ReactNode, useMemo } from 'react'
import { tv } from 'tailwind-variants'

import { encodeQr, type QrMatrix } from './qr-code.encoder'
import type { QrCodeProps } from './qr-code.types'

/** Light modules the standard asks for around the symbol, on every side. */
const QUIET_ZONE = 4

const styles = tv({
  defaultVariants: {
    size: 'md',
  },
  slots: {
    // Fixed black on white in every scheme, on purpose: a Pix code has to scan
    // in any bank app, and some readers still reject light-on-dark symbols.
    background: 'qr-code-background fill-white',
    logo: [
      'qr-code-logo absolute top-1/2 left-1/2 flex size-1/5 -translate-x-1/2 -translate-y-1/2',
      'items-center justify-center overflow-hidden rounded-md bg-white p-1',
      '[&_img]:size-full [&_img]:object-contain [&_svg]:size-full',
    ],
    modules: 'qr-code-modules fill-black',
    /**
     * Over the veiled symbol: the theme's background at 80% on top of a
     * blur wide enough to merge neighbouring modules, so the frame keeps its
     * size and place but no reader can lock onto it. Themed, unlike the
     * symbol, because it carries the caller's text and controls.
     */
    veil: [
      'qr-code-veil absolute inset-0 flex flex-col items-center justify-center gap-2',
      'bg-background/80 p-3 text-center text-foreground text-sm',
    ],
    root: 'qr-code-root relative inline-block shrink-0 overflow-hidden rounded-md text-foreground',
    svg: 'qr-code-svg block size-full',
  },
  variants: {
    veiled: {
      true: {
        logo: 'blur-md',
        svg: 'blur-md',
      },
    },
    size: {
      lg: {
        root: 'size-64',
      },
      md: {
        root: 'size-48',
      },
      sm: {
        root: 'size-32',
      },
    },
  },
})

/** Every horizontal run of dark modules as one rectangle of the path. */
function modulesPath({ modules }: QrMatrix): string {
  const segments: string[] = []

  modules.forEach((row, rowIndex) => {
    let columnIndex = 0

    while (columnIndex < row.length) {
      if (!row[columnIndex]) {
        columnIndex++
        continue
      }

      const start = columnIndex

      while (columnIndex < row.length && row[columnIndex]) {
        columnIndex++
      }

      const run = columnIndex - start
      segments.push(
        `M${start + QUIET_ZONE} ${rowIndex + QUIET_ZONE}h${run}v1h-${run}z`,
      )
    }
  })

  return segments.join('')
}

function isPresent(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false
}

function QrCode({
  label,
  level = 'M',
  logo,
  size = 'md',
  value,
  veil,
}: QrCodeProps) {
  const hasLogo = isPresent(logo)
  const veiled = isPresent(veil)
  const effectiveLevel = hasLogo ? 'H' : level

  const matrix = useMemo(
    () => encodeQr(value, { level: effectiveLevel }),
    [value, effectiveLevel],
  )
  const path = useMemo(() => modulesPath(matrix), [matrix])
  const extent = matrix.size + QUIET_ZONE * 2

  const {
    background,
    logo: logoSlot,
    modules,
    root,
    svg,
    veil: veilSlot,
  } = styles({ size, veiled })

  // An image's children are presentational, so a veil holding a button would
  // hide it from assistive technology. Veiled, the frame is a named group
  // around the caller's message and controls instead.
  const exposed = veiled
    ? ({ 'aria-label': label, role: 'group' } as const)
    : ({ 'aria-label': label, role: 'img' } as const)

  return (
    <div
      {...exposed}
      className={root()}
      data-level={effectiveLevel}
      data-size={size}
      data-testid="qr-code"
      data-veiled={veiled || undefined}
      data-version={matrix.version}
    >
      <svg
        aria-hidden="true"
        className={svg()}
        data-testid="qr-code-svg"
        shapeRendering="crispEdges"
        viewBox={`0 0 ${extent} ${extent}`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          className={background()}
          data-testid="qr-code-background"
          height={extent}
          width={extent}
        />
        <path className={modules()} d={path} data-testid="qr-code-modules" />
      </svg>
      {hasLogo ? (
        <span className={logoSlot()} data-testid="qr-code-logo">
          {logo}
        </span>
      ) : null}
      {veiled ? (
        <div className={veilSlot()} data-testid="qr-code-veil">
          {veil}
        </div>
      ) : null}
    </div>
  )
}

export { QrCode }
