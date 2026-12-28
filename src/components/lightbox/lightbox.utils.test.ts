import { describe, expect, it } from 'vitest'

import {
  clampOffset,
  clampZoom,
  LIGHTBOX_VIEW_FITTED,
  panBy,
  wrapIndex,
  zoomAround,
} from './lightbox.utils'

const bounds = {
  imageHeight: 400,
  imageWidth: 600,
  stageHeight: 400,
  stageWidth: 600,
}

describe('clampZoom', () => {
  it('holds the zoom between 100% and 400%', () => {
    expect(clampZoom(0.5)).toBe(1)
    expect(clampZoom(2.5)).toBe(2.5)
    expect(clampZoom(9)).toBe(4)
  })
})

describe('clampOffset', () => {
  it('keeps the image centred while it is no larger than the stage', () => {
    expect(
      clampOffset(
        {
          x: 80,
          y: -40,
        },
        1,
        bounds,
      ),
    ).toEqual({
      x: 0,
      y: 0,
    })
  })

  it('lets the image move only as far as its own overflow', () => {
    expect(
      clampOffset(
        {
          x: 900,
          y: -900,
        },
        2,
        bounds,
      ),
    ).toEqual({
      x: 300,
      y: -200,
    })
  })
})

describe('zoomAround', () => {
  it('keeps the anchor point where it is on screen', () => {
    const view = zoomAround(
      LIGHTBOX_VIEW_FITTED,
      2,
      {
        x: 100,
        y: 50,
      },
      bounds,
    )

    expect(view).toEqual({
      offset: {
        x: -100,
        y: -50,
      },
      zoom: 2,
    })
    expect(view.offset.x + view.zoom * 100).toBe(100)
  })

  it('returns to the fitted view at 100%', () => {
    const zoomed = {
      offset: {
        x: 120,
        y: 30,
      },
      zoom: 3,
    }

    expect(
      zoomAround(
        zoomed,
        0.4,
        {
          x: 0,
          y: 0,
        },
        bounds,
      ),
    ).toBe(LIGHTBOX_VIEW_FITTED)
  })
})

describe('panBy', () => {
  it('moves the image by the drag, held inside the stage', () => {
    const zoomed = {
      offset: {
        x: 0,
        y: 0,
      },
      zoom: 2,
    }

    expect(
      panBy(
        zoomed,
        {
          x: 50,
          y: -500,
        },
        bounds,
      ),
    ).toEqual({
      offset: {
        x: 50,
        y: -200,
      },
      zoom: 2,
    })
  })
})

describe('wrapIndex', () => {
  it('wraps past either end', () => {
    expect(wrapIndex(7, 1, 8)).toBe(0)
    expect(wrapIndex(0, -1, 8)).toBe(7)
    expect(wrapIndex(3, 1, 8)).toBe(4)
  })
})
