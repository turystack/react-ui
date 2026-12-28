import { describe, expect, it } from 'vitest'

import { cleanPastedHtml } from './rich-text-input.paste'

describe('cleanPastedHtml', () => {
  it('takes scripts, handlers, styles and pictures out', () => {
    expect(
      cleanPastedHtml(
        '<style>p{color:red}</style><p class="x" id="y" onclick="alert(1)">a<script>alert(1)</script><img src=x onerror=alert(1)></p><iframe src="//evil"></iframe>',
      ),
    ).toBe('<p>a</p>')
  })

  it('keeps the weight and the slant a style gives, and nothing else of it', () => {
    expect(
      cleanPastedHtml(
        '<p style="line-height:1.38"><span style="font-weight:700;color:#f00">a</span><span style="font-style:italic">b</span></p>',
      ),
    ).toBe(
      '<p><span style="font-weight: 700">a</span><span style="font-style: italic">b</span></p>',
    )
  })

  it('keeps the address of a link and the first number of a list', () => {
    expect(
      cleanPastedHtml(
        '<a href="https://x.com" target="_top" class="fixed">a</a><ol start="3" type="a"><li>b</li></ol>',
      ),
    ).toBe('<a href="https://x.com">a</a><ol start="3"><li>b</li></ol>')
  })

  it("keeps the engine's note of a partial copy", () => {
    expect(cleanPastedHtml('<p data-pm-slice="1 1 []">a</p>')).toBe(
      '<p data-pm-slice="1 1 []">a</p>',
    )
  })

  it('writes the cells of a table one per line', () => {
    expect(
      cleanPastedHtml('<table><tr><td>a</td><td>b</td></tr></table>'),
    ).toContain('<div>a</div><div>b</div>')
  })

  it("turns Word's painted numbers and dots into lists", () => {
    const item = (level: number, mark: string, text: string) =>
      `<p class=MsoListParagraph style='mso-list:l0 level${level} lfo1'><span style='mso-list:Ignore'>${mark}<span>&nbsp;&nbsp;</span></span>${text}</p>`

    expect(
      cleanPastedHtml(
        [
          '<p class=MsoNormal>Rules</p>',
          item(1, '1.', 'One'),
          item(2, '·', 'Inner'),
          item(1, '2.', 'Two'),
          '<p class=MsoNormal>Then</p>',
          item(1, '3.', 'Three'),
        ].join('\n'),
      ).replaceAll('\n', ''),
    ).toBe(
      '<p>Rules</p><ol><li><p>One</p><ul><li><p>Inner</p></li></ul></li><li><p>Two</p></li></ol><p>Then</p><ol start="3"><li><p>Three</p></li></ol>',
    )
  })
})
