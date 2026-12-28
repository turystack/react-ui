import { describe, expect, it } from 'vitest'

import { defaultMessages } from './tury-messages-provider.data'
import { mergeMessages } from './tury-messages-provider.utils'

describe('mergeMessages', () => {
  it('returns the defaults when nothing is overridden', () => {
    expect(mergeMessages(undefined)).toBe(defaultMessages)
  })

  it('keeps the siblings of an overridden string', () => {
    const labels = mergeMessages({
      common: {
        clear: 'Limpar',
      },
    })

    expect(labels.common.clear).toBe('Limpar')
    expect(labels.common.cancel).toBe(defaultMessages.common.cancel)
    expect(labels.common.apply).toBe(defaultMessages.common.apply)
  })

  it('keeps the groups the override does not mention', () => {
    const labels = mergeMessages({
      table: {
        empty: 'Nada encontrado',
      },
    })

    expect(labels.table.empty).toBe('Nada encontrado')
    expect(labels.list.empty).toBe(defaultMessages.list.empty)
    expect(labels.stepper.next).toBe(defaultMessages.stepper.next)
  })

  it('carries every group across', () => {
    const labels = mergeMessages({})

    expect(Object.keys(labels).sort()).toEqual(
      Object.keys(defaultMessages).sort(),
    )
  })

  it('overrides a label that interpolates', () => {
    const labels = mergeMessages({
      stepper: {
        step: (active, total) => `Etapa ${active} de ${total}`,
      },
    })

    expect(labels.stepper.step(2, 4)).toBe('Etapa 2 de 4')
    expect(defaultMessages.stepper.step(2, 4)).toBe('Step 2 of 4')
  })

  it('leaves the defaults untouched by a merge', () => {
    mergeMessages({
      common: {
        clear: 'Limpar',
      },
    })

    expect(defaultMessages.common.clear).toBe('Clear')
  })

  it('ships no Portuguese in the defaults', () => {
    const strings = Object.values(defaultMessages)
      .flatMap((group) => Object.values(group))
      .filter((value): value is string => typeof value === 'string')

    for (const value of strings) {
      expect(value).not.toMatch(/[ãõçáéíóúâêôà]/i)
    }
    expect(strings.length).toBeGreaterThan(20)
  })
})
