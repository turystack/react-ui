import { describe, expect, it } from 'vitest'

import { readableBytes, scaleBytes } from './file-size-text.utils'

describe('scaleBytes', () => {
  it('stays in bytes below the first step', () => {
    expect(scaleBytes(512, 'decimal')).toEqual({
      amount: 512,
      unit: 'B',
    })
  })

  it('climbs by thousands for the decimal system', () => {
    expect(scaleBytes(1_500_000, 'decimal')).toEqual({
      amount: 1.5,
      unit: 'MB',
    })
  })

  it('climbs by 1024 for the binary system', () => {
    expect(scaleBytes(1024 * 1024, 'binary')).toEqual({
      amount: 1,
      unit: 'MiB',
    })
  })

  it('stops at the largest unit it knows', () => {
    expect(scaleBytes(10 ** 21, 'decimal').unit).toBe('PB')
  })

  it('keeps a negative size negative', () => {
    expect(scaleBytes(-2000, 'decimal')).toEqual({
      amount: -2,
      unit: 'kB',
    })
  })
})

describe('readableBytes', () => {
  it('says a size in decimal units with one decimal', () => {
    expect(readableBytes(52_428_800, 'en')).toBe('52.4 MB')
  })

  it('says bytes as a whole number', () => {
    expect(readableBytes(512, 'en')).toBe('512 B')
  })

  it('writes the number in the reader locale', () => {
    expect(readableBytes(1_500_000, 'pt-BR')).toBe('1,5 MB')
  })
})
