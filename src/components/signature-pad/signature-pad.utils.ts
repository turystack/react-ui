export type SignaturePoint = {
  x: number
  y: number
  pressure: number // 0..1; 0.5 is the neutral width (mouse, touch)
}

export type SignatureStroke = SignaturePoint[]

export type SignatureArea = {
  width: number
  height: number
}

type SignatureCoordinate = {
  x: number
  y: number
}

export type SignatureSegment =
  | {
      kind: 'dot'
      at: SignatureCoordinate
      width: number
    }
  | {
      kind: 'line'
      from: SignatureCoordinate
      to: SignatureCoordinate
      width: number
    }
  | {
      kind: 'curve'
      from: SignatureCoordinate
      control: SignatureCoordinate
      to: SignatureCoordinate
      width: number
    }

/** Dark ink of every exported signature, whatever the scheme on screen. */
export const signatureExportInk = '#18181b'

/** Line width, in pad pixels, at neutral pressure. */
export const signatureStrokeWidth = 2.5

/** The script face of a typed signature, on screen and in both exports. */
export const typedSignatureFontFamily =
  "'Snell Roundhand', 'Segoe Script', 'Brush Script MT', cursive"

const neutralPressure = 0.5

/** Pen pressure as reported; mouse and touch draw at the neutral width. */
export function pointerPressure(pointerType: string, pressure: number) {
  if (pointerType !== 'pen' || !(pressure > 0)) {
    return neutralPressure
  }

  return Math.min(1, pressure)
}

/** 0.6× the width at no pressure, 1× at neutral, 1.4× at full pressure. */
function widthAt(pressure: number, baseWidth: number) {
  return baseWidth * (0.6 + pressure * 0.8)
}

function midpoint(
  first: SignaturePoint,
  second: SignaturePoint,
): SignatureCoordinate {
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  }
}

function coordinate(point: SignaturePoint): SignatureCoordinate {
  return {
    x: point.x,
    y: point.y,
  }
}

/**
 * The smoothed outline of one stroke: a quadratic curve through each sampled
 * point, from the midpoint before it to the midpoint after it, with straight
 * ends to the first and last points. A single point is a dot.
 */
export function strokeSegments(
  stroke: SignatureStroke,
  baseWidth = signatureStrokeWidth,
): SignatureSegment[] {
  const [first] = stroke

  if (first === undefined) {
    return []
  }

  if (stroke.length === 1) {
    return [
      {
        at: coordinate(first),
        kind: 'dot',
        width: widthAt(first.pressure, baseWidth),
      },
    ]
  }

  const segments: SignatureSegment[] = []
  const second = stroke[1] as SignaturePoint
  segments.push({
    from: coordinate(first),
    kind: 'line',
    to: midpoint(first, second),
    width: widthAt((first.pressure + second.pressure) / 2, baseWidth),
  })

  for (let index = 1; index < stroke.length - 1; index += 1) {
    const previous = stroke[index - 1] as SignaturePoint
    const current = stroke[index] as SignaturePoint
    const next = stroke[index + 1] as SignaturePoint
    segments.push({
      control: coordinate(current),
      from: midpoint(previous, current),
      kind: 'curve',
      to: midpoint(current, next),
      width: widthAt(current.pressure, baseWidth),
    })
  }

  const beforeLast = stroke[stroke.length - 2] as SignaturePoint
  const last = stroke[stroke.length - 1] as SignaturePoint
  segments.push({
    from: midpoint(beforeLast, last),
    kind: 'line',
    to: coordinate(last),
    width: widthAt((beforeLast.pressure + last.pressure) / 2, baseWidth),
  })

  return segments
}

/** Paints the strokes in `ink` on a context already scaled to pad pixels. */
export function paintStrokes(
  context: CanvasRenderingContext2D,
  strokes: readonly SignatureStroke[],
  ink: string,
) {
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.strokeStyle = ink
  context.fillStyle = ink

  for (const stroke of strokes) {
    for (const segment of strokeSegments(stroke)) {
      context.beginPath()
      if (segment.kind === 'dot') {
        context.arc(
          segment.at.x,
          segment.at.y,
          segment.width / 2,
          0,
          Math.PI * 2,
        )
        context.fill()
        continue
      }
      context.lineWidth = segment.width
      context.moveTo(segment.from.x, segment.from.y)
      if (segment.kind === 'curve') {
        context.quadraticCurveTo(
          segment.control.x,
          segment.control.y,
          segment.to.x,
          segment.to.y,
        )
      } else {
        context.lineTo(segment.to.x, segment.to.y)
      }
      context.stroke()
    }
  }
}

/** Font size, in pad pixels, that fits `name` on one line of the area. */
export function typedSignatureFontSize(name: string, area: SignatureArea) {
  const byHeight = area.height * 0.4
  const byWidth = (area.width * 0.9) / Math.max(1, name.length * 0.45)

  return Math.max(8, Math.min(byHeight, byWidth))
}

/** Paints a typed name centred on the pad's baseline, in `ink`. */
export function paintTypedName(
  context: CanvasRenderingContext2D,
  name: string,
  area: SignatureArea,
  ink: string,
) {
  context.fillStyle = ink
  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  context.font = `${typedSignatureFontSize(name, area)}px ${typedSignatureFontFamily}`
  context.fillText(name, area.width / 2, area.height * 0.72, area.width * 0.9)
}

function round(value: number) {
  return Math.round(value * 100) / 100
}

function escapeXml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function svgDocument(area: SignatureArea, body: string) {
  const width = round(area.width)
  const height = round(area.height)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`
}

function segmentElement(segment: SignatureSegment) {
  if (segment.kind === 'dot') {
    return `<circle cx="${round(segment.at.x)}" cy="${round(segment.at.y)}" r="${round(segment.width / 2)}" fill="${signatureExportInk}"/>`
  }

  const start = `M${round(segment.from.x)} ${round(segment.from.y)}`
  const path =
    segment.kind === 'curve'
      ? `${start} Q${round(segment.control.x)} ${round(segment.control.y)} ${round(segment.to.x)} ${round(segment.to.y)}`
      : `${start} L${round(segment.to.x)} ${round(segment.to.y)}`

  return `<path d="${path}" stroke-width="${round(segment.width)}"/>`
}

/** The drawn signature as a standalone SVG: dark ink, no background. */
export function strokesSvg(
  strokes: readonly SignatureStroke[],
  area: SignatureArea,
) {
  const elements = strokes
    .flatMap((stroke) => strokeSegments(stroke))
    .map(segmentElement)
    .join('')

  return svgDocument(
    area,
    `<g fill="none" stroke="${signatureExportInk}" stroke-linecap="round" stroke-linejoin="round">${elements}</g>`,
  )
}

/** The typed signature as a standalone SVG: dark ink, no background. */
export function typedNameSvg(name: string, area: SignatureArea) {
  const fontSize = round(typedSignatureFontSize(name, area))

  return svgDocument(
    area,
    `<text x="${round(area.width / 2)}" y="${round(area.height * 0.72)}" fill="${signatureExportInk}" font-family="${escapeXml(typedSignatureFontFamily)}" font-size="${fontSize}" text-anchor="middle">${escapeXml(name)}</text>`,
  )
}

/**
 * Renders `paint` on an offscreen canvas `pixelRatio` times the area and
 * resolves its PNG — null when the browser cannot draw or encode it.
 */
export function exportPng(
  area: SignatureArea,
  pixelRatio: number,
  paint: (context: CanvasRenderingContext2D) => void,
): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(area.width * pixelRatio))
  canvas.height = Math.max(1, Math.round(area.height * pixelRatio))
  const context = canvas.getContext('2d')

  if (!context) {
    return Promise.resolve(null)
  }

  context.scale(pixelRatio, pixelRatio)
  paint(context)

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
}
