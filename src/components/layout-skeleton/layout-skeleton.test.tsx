import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { colorSchemeScript } from '@/components/color-scheme-provider'
import { Layout } from '@/components/layout'

import { LayoutSkeleton } from './layout-skeleton'
import {
  type LayoutSkeletonOptions,
  renderLayoutSkeleton,
} from './layout-skeleton.static'

describe('LayoutSkeleton', () => {
  it.each(['centered', 'sidebar', 'split'] as const)(
    'draws the %s shell with nothing to read or to reach',
    (layout) => {
      render(<LayoutSkeleton layout={layout} />)

      const outline = screen.getByTestId('layout-skeleton')

      expect(outline).toHaveAttribute('aria-hidden', 'true')
      expect(outline).toHaveAttribute('inert')
      expect(outline).toHaveTextContent('')
      expect(outline.querySelector('.layout-root')).not.toBeNull()
    },
  )
})

type ShowFrame = (...values: unknown[]) => void

/** The function the script is the text of, and the values it is called with. */
function functionOf(options: LayoutSkeletonOptions) {
  const textOf = Function.prototype.toString
  let showFrame: ShowFrame | undefined

  // Put back below: it is where the page's function becomes text.
  Function.prototype.toString = function (this: ShowFrame) {
    if (this.name === 'showFrame') {
      showFrame = this
    }

    return textOf.call(this)
  }

  try {
    const { script } = renderLayoutSkeleton(options)
    const values = script.slice(script.lastIndexOf('})(') + 3, -1)

    return {
      showFrame: showFrame as ShowFrame,
      values: JSON.parse(`[${values}]`) as unknown[],
    }
  } finally {
    Function.prototype.toString = textOf
  }
}

// As text it proves it stands on its own in the page; called, the same run is
// the module's own code, and its coverage counts.
describe.each([
  ['as the text the page runs', 'text'],
  ['as the function the text is made of', 'function'],
])('renderLayoutSkeleton, %s', (_name, form) => {
  /** A page as the build writes it: the outline, the empty root, the script. */
  function open(options: Omit<LayoutSkeletonOptions, 'rootId'>) {
    const { html, script } = renderLayoutSkeleton({
      ...options,
      rootId: 'root',
    })

    document.body.innerHTML = `${html}<div id="root"></div>`

    if (form === 'function') {
      const { showFrame, values } = functionOf({ ...options, rootId: 'root' })

      // The scheme is a script of its own, tested beside the provider.
      // biome-ignore lint/security/noGlobalEval: an inline script is text the page runs, and this is that text
      window.eval(colorSchemeScript())
      showFrame(...values)
    } else {
      // biome-ignore lint/security/noGlobalEval: an inline script is text the page runs, and this is that text
      window.eval(script)
    }
  }

  function shown() {
    const frame = document.querySelector('[data-skeleton-frame]:not([hidden])')

    return (
      frame?.querySelector('[data-layout]')?.getAttribute('data-layout') ?? null
    )
  }

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
    }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
    document.body.innerHTML = ''
    document.documentElement.className = ''
    // biome-ignore lint/suspicious/noDocumentCookie: the page reads the rail's state before any API of ours exists
    document.cookie = 'sidebar_state=; max-age=0'
    history.replaceState(null, '', '/')
  })

  it('shows the first frame whose condition holds, by what is kept or by the address', () => {
    const frames: LayoutSkeletonOptions['frames'] = [
      {
        layout: 'centered',
        when: {
          is: 'setup',
          storage: 'store.layout',
        },
      },
      {
        layout: 'split',
        when: {
          is: 'store',
          search: 'client_id',
        },
      },
      {
        layout: 'sidebar',
      },
    ]

    open({
      frames,
    })
    expect(shown()).toBe('sidebar')

    history.replaceState(null, '', '/?client_id=store')
    open({
      frames,
    })
    expect(shown()).toBe('split')

    localStorage.setItem('store.layout', 'setup')
    open({
      frames,
    })
    expect(shown()).toBe('centered')
  })

  it('shows nothing to who does not meet the condition of the whole page', () => {
    const options: Omit<LayoutSkeletonOptions, 'rootId'> = {
      frames: [
        {
          layout: 'sidebar',
        },
      ],
      onlyWhen: {
        storage: 'store.session',
      },
    }

    open(options)
    expect(shown()).toBeNull()

    localStorage.setItem('store.session', '1')
    open(options)
    expect(shown()).toBe('sidebar')
  })

  it('opens in the scheme the person chose, or in the one of the device', () => {
    const options: Omit<LayoutSkeletonOptions, 'rootId'> = {
      frames: [
        {
          layout: 'sidebar',
        },
      ],
    }

    open(options)
    expect(document.documentElement).toHaveClass('light')

    document.documentElement.className = ''
    localStorage.setItem('turystack-color-scheme', 'dark')
    open(options)
    expect(document.documentElement).toHaveClass('dark')
  })

  it('draws the rail collapsed for who left it so, as the rail draws itself', () => {
    // biome-ignore lint/suspicious/noDocumentCookie: the page reads the rail's state before any API of ours exists
    document.cookie = 'sidebar_state=false'
    open({
      frames: [
        {
          layout: 'sidebar',
        },
      ],
    })

    const real = document.createElement('div')

    real.innerHTML = renderToStaticMarkup(
      <Layout.Sidebar.Provider defaultOpen={false}>
        <Layout.Sidebar collapsible="hover">{null}</Layout.Sidebar>
      </Layout.Sidebar.Provider>,
    )

    const stateOf = (scope: ParentNode, selector: string) => {
      const { collapsible, expanded, pinned, state } =
        scope.querySelector<HTMLElement>(selector)?.dataset ?? {}

      return {
        collapsible,
        expanded,
        pinned,
        state,
      }
    }

    for (const part of ['[data-slot="sidebar"]', '[data-sidebar="sidebar"]']) {
      expect(stateOf(document, part)).toEqual(stateOf(real, part))
    }
  })

  it('leaves once the app draws its shell, and stays while it draws nothing', async () => {
    open({
      frames: [
        {
          layout: 'sidebar',
        },
      ],
    })

    const root = document.getElementById('root') as HTMLElement

    root.innerHTML = '<div></div>'
    await Promise.resolve()
    expect(shown()).toBe('sidebar')

    root.innerHTML = '<div class="layout-root"></div>'
    await Promise.resolve()
    expect(shown()).toBeNull()
  })

  it('gives way to a failure the app writes without a shell', async () => {
    open({
      frames: [
        {
          layout: 'sidebar',
        },
      ],
    })

    const root = document.getElementById('root') as HTMLElement

    root.textContent = 'Something went wrong'
    await Promise.resolve()
    expect(shown()).toBeNull()
  })

  it('opens in the dark for a device in the dark', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
    }))
    open({
      frames: [
        {
          layout: 'sidebar',
        },
      ],
    })

    expect(document.documentElement).toHaveClass('dark')
  })

  it('draws nothing, and breaks nothing, where the browser keeps nothing', () => {
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new DOMException('denied', 'SecurityError')
      })

    try {
      open({
        frames: [
          {
            layout: 'sidebar',
          },
        ],
      })
      expect(shown()).toBeNull()
    } finally {
      getItem.mockRestore()
    }
  })

  it('lets no value close the script it is written into', () => {
    const { script } = renderLayoutSkeleton({
      frames: [
        {
          layout: 'sidebar',
          when: {
            is: '</script>',
            storage: 'x',
          },
        },
      ],
      rootId: 'root',
    })

    expect(script).not.toContain('</script>')
  })
})
