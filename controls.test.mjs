import { test } from 'node:test'
import assert from 'node:assert/strict'
import { command, displayState, litLamps, optionLabel, stepTarget } from './controls.js'

const ac = {
  entity_id: 'climate.room',
  state: 'cool',
  attributes: {
    min_temp: 16,
    max_temp: 31,
    target_temp_step: 0.5,
    temperature: 26,
    hvac_modes: ['off', 'heat', 'cool'],
    fan_modes: ['自动', '二档'],
  },
}
test('读数、离线状态和未知档位不能生成控制请求', () => {
  for (const domain of ['binary_sensor', 'sensor', 'event'])
    assert.equal(command({ entity_id: domain + '.test', state: 'on' }, 'power'), null)
  for (const state of ['unavailable', 'unknown']) assert.equal(command({ ...ac, state }, 'power'), null)
  assert.equal(command(ac, 'fan', '不存在'), null)
  assert.equal(command(ac, 'mode', 'cool'), null)
})
test('开关使用明确的目标，关机时只能开机或选模式', () => {
  const off = { ...ac, state: 'off' }
  assert.equal(command(off, 'warmer'), null)
  assert.equal(command(off, 'fan', '自动'), null)
  assert.equal(command(off, 'mode', 'heat').data.hvac_mode, 'heat')
  assert.equal(command(off, 'power').matches({ ...ac, state: 'unavailable' }), false)
  assert.equal(command(off, 'power').matches(ac), true)
  assert.equal(command(ac, 'power').service, 'turn_off')
  assert.equal(command(ac, 'fan', '二档').data.fan_mode, '二档')
})
test('温度步进、边界和设备确认依据当前属性', () => {
  assert.equal(command(ac, 'warmer').data.temperature, 26.5)
  const cooler = command(ac, 'cooler')
  assert.equal(cooler.matches(ac), false)
  assert.equal(cooler.matches({ ...ac, attributes: { temperature: 25.5 } }), true)
  assert.equal(command({ ...ac, attributes: { ...ac.attributes, temperature: 16 } }, 'cooler'), null)
  assert.equal(command({ ...ac, attributes: { ...ac.attributes, temperature: 31 } }, 'warmer'), null)
  assert.equal(command({ ...ac, state: 'fan_only' }, 'cooler'), null)
})
test('变温室只精简显示，服务收到完整档位', () => {
  const raw = '-3℃（鱼鲜）或44℉'
  const s = { entity_id: 'select.fridge', state: 'OFF', attributes: { options: ['OFF', raw] } }
  assert.equal(optionLabel(raw), '-3°C（鱼鲜）')
  assert.equal(command(s, 'option', raw).data.option, raw)
  assert.equal(command(s, 'option', '-3°C'), null)
})

test('熄屏前验证读数和按钮类型，首次使用允许按钮没有历史时间', () => {
  const s = { entity_id: 'sensor.desk', state: 'on', attributes: { screens: 3, lit: 2 } }
  const b = { entity_id: 'button.blank', state: 'unknown' }
  const request = command(s, 'blank', b)
  assert.equal(request.domain, 'button')
  assert.equal(request.service, 'press')
  assert.deepEqual(request.data, { entity_id: b.entity_id })
  assert.equal(displayState(s, b).detail, '2 / 3 块屏幕亮着')
  assert.equal(request.matches({ ...b, state: 'off' }), false)
  assert.equal(request.matches({ ...s, state: 'offline' }), false)
  assert.equal(request.matches({ ...s, state: 'off' }), true)
  assert.equal(command(s, 'power'), null)
  for (const wrong of ['switch.desk', 'light.desk', 'script.desk'])
    assert.equal(command(s, 'blank', { ...b, entity_id: wrong }), null)
  for (const state of ['off', 'offline', 'unknown', 'unavailable'])
    assert.equal(command({ ...s, state }, 'blank', b), null)
  assert.equal(command(s, 'blank', { ...b, state: 'unavailable' }), null)
  assert.equal(command(s, 'blank', undefined), null)
})

test('已熄屏时只能按下独立的唤醒按钮，回报必须来自同一传感器', () => {
  const off = { entity_id: 'sensor.desk', state: 'off', attributes: { screens: 3, lit: 0 } }
  const blank = { entity_id: 'button.blank', state: 'unknown' }
  const wake = { entity_id: 'button.wake', state: 'unknown' }
  const active = displayState(off, blank, wake)
  assert.equal(active.action, 'wake')
  assert.equal(active.label, '唤醒')
  const request = command(off, active.action, wake)
  assert.equal(request.domain, 'button')
  assert.equal(request.service, 'press')
  assert.deepEqual(request.data, { entity_id: wake.entity_id })
  assert.equal(request.matches(off), false)
  assert.equal(request.matches({ ...wake, state: 'on' }), false)
  assert.equal(request.matches({ ...off, state: 'on' }), true)
  assert.equal(displayState({ ...off, state: 'on' }, blank, wake).action, 'blank')
  for (const state of ['on', 'unknown', 'offline', 'unavailable'])
    assert.equal(command({ ...off, state }, 'wake', wake), null)
  assert.equal(command(off, 'wake', { ...wake, entity_id: 'switch.host' }), null)
  assert.equal(command(off, 'wake', { ...wake, state: 'unavailable' }), null)
  assert.equal(command(off, 'power'), null)
})

test('旧配置或唤醒按钮不可用时保留键鼠提示，拒绝复用熄屏按钮', () => {
  const off = { entity_id: 'sensor.desk', state: 'off' }
  const b = { entity_id: 'button.blank', state: 'unknown' }
  for (const wake of [undefined, b, { entity_id: 'button.wake', state: 'unavailable' }]) {
    const view = displayState(off, b, wake)
    assert.equal(view.action, undefined)
    assert.match(view.detail, /键鼠唤醒/)
  }
})

test('直接选温度只允许设备范围和步进内的数值，关机、送风不触发', () => {
  assert.equal(command(ac, 'temperature', 29).data.temperature, 29)
  for (const value of [16.25, '18', 26, 32, NaN, undefined])
    assert.equal(command(ac, 'temperature', value), null)
  for (const state of ['off', 'fan_only', 'unavailable'])
    assert.equal(command({ ...ac, state }, 'temperature', 23), null)
  assert.equal(command({ ...ac, attributes: { temperature: 25 } }, 'temperature', 23), null)
  assert.equal(command({ ...ac, entity_id: 'sensor.temp' }, 'temperature', 23), null)
  assert.equal(stepTarget(ac, 1, 27.5), 28)
  assert.equal(stepTarget(ac, 1, 31), null)
})

test('关亮灯只接纳已开且未受保护的灯具，同一实体只发送一次', () => {
  const ids = ['light.one', 'switch.two', 'switch.socket', 'switch.meter', 'light.off',
    'light.gone', 'switch.plug', 'automation.timer', 'switch.camera']
  const cards = ids.map((entity) => ({ entity }))
  cards.push(cards[0])
  cards[2].guard = 'socket'
  cards[8].guard = 'camera'
  const states = Object.fromEntries(ids.map((entity_id) => [entity_id, { entity_id, state: 'on' }]))
  states['light.off'].state = 'off'
  states['light.gone'].state = 'unavailable'
  const result = litLamps(cards, new Set(ids.filter((id) => id !== 'switch.plug')),
    { 'switch.meter': 'sensor.meter' }, states)
  assert.deepEqual(result.map((r) => r.entity), ['light.one', 'switch.two'])
})
