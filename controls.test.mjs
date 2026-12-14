import { test } from 'node:test'
import assert from 'node:assert/strict'
import { command, displayState, optionLabel } from './controls.js'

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

test('显示器只允许按下熄屏按钮，首次使用允许按钮没有历史时间', () => {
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
