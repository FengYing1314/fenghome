import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tokenCounts, readSchedule, makeSchedule, hermesPanel } from './hermes.js'

test('用量按计费字段相加，推理不重复算，未采集和零次分开', () => {
  assert.deepEqual(tokenCounts(null), {})
  const row = { input: 20, output: 5, reasoning: 2, read: 60, write: 10, calls: 2 }
  assert.equal(tokenCounts(row).total, 95)
  assert.equal(tokenCounts({input: 0, output: 0, read: 0, write: 0}).total, 0)
})

test('常见计划可双向转换，保留自定义 Cron 和周日，单次使用调度器时区', () => {
  for (const v of ['0 8 * * *', '30 9 * * 1-5', '0 23 * * 0', 'every 30m', '15 8 1 * *'])
    assert.equal(makeSchedule(readSchedule(v)), v)
  assert.equal(readSchedule('0 23 * * 0').label, '每周日 23:00')
  const spec = readSchedule('2035-01-01T17:15:00+00:00')
  assert.equal(makeSchedule(spec), '2035-01-02T01:15:00')
})

test('未配置或非管理员隐藏 Hermes 卡片', () => {
  const panel = {config: {hermes: true}, hass: {user: {is_admin: false}, config: {components: ['feng_containers']}}}
  assert.equal(hermesPanel(panel), '')
  panel.hass.user.is_admin = true
  assert.match(hermesPanel(panel), /新建任务/)
  panel.config.hermes = false
  assert.equal(hermesPanel(panel), '')
})

test('密钥花费保留小额扣费精度，未知金额不补零', async () => {
  const {dollars} = await import('./hermes.js')
  assert.equal(dollars('0.04358'), '$0.04358')
  assert.equal(dollars('0.000002'), '$0.000002')
  assert.equal(dollars('0'), '$0.00')
  assert.equal(dollars(null), '—')
})
