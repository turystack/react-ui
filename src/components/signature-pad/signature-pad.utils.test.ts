import { describe, expect, it } from 'vitest'

import {
  pointerPressure,
  signatureExportInk,
  strokeSegments,
  strokesSvg,
  typedNameSvg,
  typedSignatureFontSize,
} from './signature-pad.utils'

const point = (x: number, y: number, pressure = 0.5) => ({
  pressure,
  x,
  y,
})

describe('pointerPressure', () => {
  it('reads a pen and draws mouse and touch at the neutral width', () => {
    expect(pointerPressure('pen', 0.9)).toBe(0.9)
    expect(pointerPressure('pen', 1.4)).toBe(1)
    expect(pointerPressure('pen', 0)).toBe(0.5)
    expect(pointerPressure('mouse', 0.2)).toBe(0.5)
    expect(pointerPressure('touch', 1)).toBe(0.5)
  })
})

describe('strokeSegments', () => {
  it('is nothing for no point and a dot for one', () => {
    expect(strokeSegments([])).toEqual([])
    expect(strokeSegments([point(4, 6)], 2)).toEqual([
      {
        at: {
          x: 4,
          y: 6,
        },
        kind: 'dot',
        width: 2,
      },
    ])
  })

  it('curves through each inner point between the midpoints around it', () => {
    const segments = strokeSegments(
      [point(0, 0), point(10, 0), point(10, 10)],
      2,
    )

    expect(segments.map((segment) => segment.kind)).toEqual([
      'line',
      'curve',
      'line',
    ])
    expect(segments[0]).toMatchObject({
      from: {
        x: 0,
        y: 0,
      },
      to: {
        x: 5,
        y: 0,
      },
    })
    expect(segments[1]).toMatchObject({
      control: {
        x: 10,
        y: 0,
      },
      from: {
        x: 5,
        y: 0,
      },
      to: {
        x: 10,
        y: 5,
      },
    })
    expect(segments[2]).toMatchObject({
      from: {
        x: 10,
        y: 5,
      },
      to: {
        x: 10,
        y: 10,
      },
    })
  })

  it('widens with pressure', () => {
    const [light] = strokeSegments([point(0, 0, 0.1), point(1, 1, 0.1)], 2)
    const [heavy] = strokeSegments([point(0, 0, 1), point(1, 1, 1)], 2)

    expect(heavy?.width).toBeGreaterThan(light?.width ?? 0)
  })
})

describe('strokesSvg', () => {
  it('writes a standalone SVG of the area, in dark ink, with no background', () => {
    const svg = strokesSvg(
      [[point(0, 0), point(10, 0), point(10, 10)], [point(20, 20)]],
      {
        height: 160,
        width: 400,
      },
    )

    expect(svg).toMatch(
      /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="400" height="160" viewBox="0 0 400 160">/,
    )
    expect(svg).toContain(`stroke="${signatureExportInk}"`)
    expect(svg).toContain('d="M5 0 Q10 0 10 5"')
    expect(svg).toContain('<circle cx="20" cy="20"')
    expect(svg).not.toContain('<rect')
  })
})

describe('typedNameSvg', () => {
  it('escapes the name and writes it on the baseline', () => {
    const svg = typedNameSvg('Ana & "Bia"', {
      height: 100,
      width: 400,
    })

    expect(svg).toContain('>Ana &amp; &quot;Bia&quot;</text>')
    expect(svg).toContain('y="72"')
    expect(svg).toContain(`fill="${signatureExportInk}"`)
  })
})

describe('typedSignatureFontSize', () => {
  it('is bound by the height for a short name and by the width for a long one', () => {
    const area = {
      height: 100,
      width: 400,
    }

    expect(typedSignatureFontSize('Ana', area)).toBe(40)
    expect(typedSignatureFontSize('A'.repeat(80), area)).toBe(10)
  })
})
