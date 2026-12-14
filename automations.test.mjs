import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lastRun, ruleIndex, ruleState, ruleStatus } from './automations.js'
const state = (id, name) => ({ attributes: { id, friendly_name: name }, state: 'on' })
const states = {
  'sensor.ignore': state('99', '照明 · 温度'),
  'automation.a': state('a/1', '照明 · 书桌'),
  'automation.b': state('b', '晚安'),
  'automation.c': state(undefined, '没有编辑 ID'),
}
const config = {
  groups: [
    { title: '灯光', prefix: '照明' },
    { title: '后备', prefix: '照明 ·' },
  ],
}

test('自动化按名称前缀归入首个匹配分组，未分类规则保留，跳过普通实体', () => {
  const groups = ruleIndex(states, config, true)
  assert.deepEqual(
    groups.map((g) => [g.title, g.items.length]),
    [
      ['灯光', 1],
      ['其他自动化', 2],
    ],
  )
  assert.equal(groups[0].items[0].edit, 'a%2F1')
  assert.equal(groups[1].items[1].edit, '')
  assert.equal(
    ruleIndex(states, {}, false)[0].items.some((c) => c.edit),
    false,
  )
  assert.deepEqual(ruleIndex({}, config, true), [])
})
test('启用、正在执行和不可用是不同状态', () => {
  assert.equal(ruleStatus(states['automation.a']), '已启用')
  assert.equal(ruleStatus({ state: 'on', attributes: { current: 2 } }), '执行中')
  assert.equal(ruleStatus({ state: 'off', attributes: {} }), '已停用')
  assert.equal(ruleState('unknown'), 'unavailable')
})
test('上次触发按 HA 所在时区显示，无记录和错误时间分开处理', () => {
  assert.equal(lastRun(null), '暂无记录')
  assert.equal(lastRun('invalid'), '时间未知')
  assert.match(lastRun('2026-04-05T18:07:00Z', 'Asia/Shanghai'), /04\/06 02:07/)
})
