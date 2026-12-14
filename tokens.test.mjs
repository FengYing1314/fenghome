import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tokens, palettes } from './tokens.js'

function luminance(hex) {
  const color = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex
  const [r, g, b] = color.match(/../g).map((c) => {
    const v = parseInt(c, 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test('明暗两种主题与四种强调色在实色背景上的普通文字对比度至少为 4.5', () => {
  const [day, night] = tokens.split(':host([dark])')
  for (const theme of [day, night]) {
    const value = (key) => theme.match(new RegExp('--' + key + ':#([a-f0-9]+)'))[1]
    const text = ['ink', 'sub', 'gold', 'warning', 'danger', 'skyblue', 'lavender'].map(value)
    for (const palette of Object.values(palettes))
      text.push(palette[theme === day ? 1 : 2].slice(1))
    for (const bg of ['paper', 'panel', 'quiet'].map(value)) {
      for (const fg of text) {
        const [a, b] = [luminance(bg), luminance(fg)].sort((x, y) => y - x)
        assert.ok((a + 0.05) / (b + 0.05) >= 4.5, fg + ' on ' + bg)
      }
    }
  }
})
