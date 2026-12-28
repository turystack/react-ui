import { describe, expect, it } from 'vitest'
import * as ReactUi from '../src/index'

import { Button, Layout, Select } from '../src/index'

describe('@turystack/react-ui public API', () => {
  it('does not expose application theme contracts', () => {
    expect(ReactUi).not.toHaveProperty('Theme')
    expect(ReactUi).not.toHaveProperty('ThemeProvider')
    expect(ReactUi).not.toHaveProperty('ThemeContext')
    expect(ReactUi).not.toHaveProperty('useTheme')
  })

  it('exports the core compatibility components', () => {
    expect(Button).toBeTypeOf('function')
    expect(Select).toBeTypeOf('function')
    expect(Layout.Sidebar).toBeTypeOf('function')
  })

  it('no longer exposes the retired names', () => {
    expect(ReactUi).not.toHaveProperty('OABusProvider')
    expect(ReactUi).not.toHaveProperty('Brand')
    expect(ReactUi).not.toHaveProperty('SelectSheet')
  })
})
