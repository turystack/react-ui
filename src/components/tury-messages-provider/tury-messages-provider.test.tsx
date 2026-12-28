import { render, renderHook, screen } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { describe, expect, it } from 'vitest'

import { TuryMessagesProvider } from './tury-messages-provider'
import { defaultMessages } from './tury-messages-provider.data'
import type { PartialTuryMessages } from './tury-messages-provider.types'
import { useTuryMessages } from './use-tury-messages'

function wrapper(messages?: PartialTuryMessages) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <TuryMessagesProvider messages={messages}>
        {children}
      </TuryMessagesProvider>
    )
  }
}

describe('useTuryMessages', () => {
  it('falls back to the defaults with no provider, so a stray primitive still has words', () => {
    const { result } = renderHook(() => useTuryMessages())

    expect(result.current.table.empty).toBe(defaultMessages.table.empty)
  })

  it('delivers an override', () => {
    const { result } = renderHook(() => useTuryMessages(), {
      wrapper: wrapper({
        table: {
          empty: 'Nenhum registro encontrado',
        },
      }),
    })

    expect(result.current.table.empty).toBe('Nenhum registro encontrado')
  })

  it('keeps the strings the override does not mention', () => {
    const { result } = renderHook(() => useTuryMessages(), {
      wrapper: wrapper({
        common: {
          clear: 'Limpar',
        },
      }),
    })

    expect(result.current.common.clear).toBe('Limpar')
    expect(result.current.common.cancel).toBe(defaultMessages.common.cancel)
    expect(result.current.list.empty).toBe(defaultMessages.list.empty)
  })

  it('lets a nested provider translate one region of a page', () => {
    function Probe() {
      return <span>{useTuryMessages().common.cancel}</span>
    }

    render(
      <TuryMessagesProvider>
        <Probe />
        <TuryMessagesProvider
          messages={{
            common: {
              cancel: 'Cancelar',
            },
          }}
        >
          <Probe />
        </TuryMessagesProvider>
      </TuryMessagesProvider>,
    )

    expect(screen.getByText('Cancel')).toBeInTheDocument()
    expect(screen.getByText('Cancelar')).toBeInTheDocument()
  })
})
