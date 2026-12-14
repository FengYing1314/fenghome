import { test } from 'node:test'
import assert from 'node:assert/strict'
import { views, states } from './demo/data.js'
import { applyDevices, labeledDevices } from './devices.js'
import { withCatalog } from './catalog.mjs'
import { command } from './controls.js'

const lamp = { kind: 'lamp', room: '餐厅', entity: 'light.desk', name: '阅读灯' }
const outlet = {
  kind: 'outlet',
  room: '餐厅',
  entity: 'switch.test',
  name: '插座',
  power: 'sensor.power',
}
const extra = {
  ...states,
  'light.desk': { state: 'off', entity_id: 'light.desk', attributes: {} },
  'switch.test': { state: 'on', attributes: {} },
  'sensor.power': { state: '12', attributes: { device_class: 'power' } },
  'sensor.cell': { state: '14', attributes: { unit_of_measurement: '%' } },
  'climate.office': { state: 'off', attributes: {} },
}
const entries = [
  lamp,
  outlet,
  { kind: 'room', room: '餐厅', entity: 'climate.office', name: '空调' },
  { kind: 'battery', room: '餐厅', entity: 'sensor.cell', name: '电池' },
]
const dining = (p) => p.rooms.find((r) => r.title === '餐厅')
test('新增四类设备，跨页统计、开关和功率一致，保留原配置', () => {
  const orig = structuredClone(views)
  const [rooms, lights, batteries, overview] = ['rooms', 'lights', 'batteries', 'overview'].map(
    (path) => {
      const { page, issues } = applyDevices(views[path], entries, extra)
      assert.deepEqual(issues, [])
      return page
    },
  )
  assert.deepEqual(views, orig)
  assert.equal(dining(rooms).controls.at(-2).guard, 'socket')
  assert.equal(rooms.powerMeters[outlet.entity], outlet.power)
  assert.equal(dining(overview).lamps.at(-1), lamp.entity)
  assert.equal(lights.groups.at(-1).items.at(-1).entity, lamp.entity)
  assert.equal(overview.lights.at(-1).name, '餐厅阅读灯')
  assert.equal(overview.climate.at(-1).entity, 'climate.office')
  assert.equal(batteries.batteries.at(-1).entity, 'sensor.cell')
  assert.equal(overview.batteries.at(-1).entity, 'sensor.cell')
  assert.equal(command(extra[lamp.entity], 'power').service, 'turn_on')
  assert.deepEqual(applyDevices(rooms, entries, extra).page, rooms)
})
test('重复、冲突、无区域、错类型、缺实体和无效电量保留原卡并给出提示', () => {
  const bad = [
    null,
    { ...lamp, room: null },
    { ...lamp, room: '储物室' },
    { ...lamp, kind: 'conflict' },
    { ...outlet, power: 'sensor.cell' },
    { ...lamp, entity: 'sensor.cell' },
    { ...lamp, entity: 'switch.missing' },
  ]
  const { page, issues } = applyDevices(views.rooms, bad, extra)
  assert.deepEqual(page, views.rooms)
  assert.equal(issues.length, bad.length)
  assert.equal(applyDevices(views.rooms, [lamp, lamp], extra).issues.length, 1)
  assert.equal(
    applyDevices(views.batteries, [{ ...entries.at(-1), entity: 'sensor.power' }], extra).issues
      .length,
    1,
  )
})
test('标签只读一次，实体区域优先，其次继承设备区域，隐藏和禁用项跳过', async () => {
  const labels = { outlet: 'plug', lamp: 'light', room: 'room' }
  let n = 0
  const hass = {
    connection: {},
    states: extra,
    devices: { test: { area_id: 'd' } },
    areas: { d: { name: '餐厅' }, l: { name: '客厅' } },
    callWS: async ({ type }) => {
      assert.equal(type, 'config/entity_registry/list')
      n++
      return [
        { labels: ['plug'], entity_id: outlet.entity, device_id: 'test', name: '插座' },
        { labels: ['light'], entity_id: lamp.entity, device_id: 'test', area_id: 'l', name: '灯' },
        { labels: ['light', 'room'], entity_id: 'switch.main' },
        { labels: ['room'], entity_id: 'sensor.cell', hidden_by: 'user' },
        { labels: ['light'], entity_id: 'switch.guest', disabled_by: 'user' },
        { entity_id: outlet.power, device_id: 'test' },
      ]
    },
  }
  const [a, b] = await Promise.all([labeledDevices(hass, labels), labeledDevices(hass, labels)])
  assert.equal(n, 1)
  assert.deepEqual(a, b)
  assert.equal(a.length, 3)
  assert.equal(a[0].power, outlet.power)
  assert.equal(a[0].room, '餐厅')
  assert.equal(a[1].room, '客厅')
  assert.equal(a[2].kind, 'conflict')
})
test('清单一次写入相关视图，拒绝重复和错误区域，保留其他页面', () => {
  const source = { views: Object.values(views).map((c) => ({ cards: [c] })) }
  const result = withCatalog(source, entries)
  assert.equal(result.views.filter((v) => v.cards[0].catalog).length, 4)
  assert.deepEqual(result.views.at(-1), source.views.at(-1))
  assert.throws(() => withCatalog(source, [lamp, lamp]), /重复/)
  assert.throws(() => withCatalog(source, [{ ...lamp, room: '未知' }]), /房间/)
})

test('固定配置里的插座不能通过灯光标签绕过断电确认', () => {
  const base = { ...views.lights, devicePinned: ['switch.desk'] }
  const { page } = applyDevices(base, [{ ...lamp, entity: 'switch.desk' }], extra)
  assert.deepEqual(page, base)
})
