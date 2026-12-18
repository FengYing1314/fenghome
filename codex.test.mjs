import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quotaState, sample, report } from './codex.js'
import { demoCodex } from './demo/codex.js'

test('只报告本周期有效的官方额度，耗尽保留零值', () => {
  const data = demoCodex()
  data.quota.windows[0].used = 100
  const values = quotaState(data.quota, data.clock)
  assert.equal(values[0].left, 0)
  assert.equal(values[1].name, '周额度')
  assert.equal(quotaState(data.quota, data.clock + 901).length, 0)
  data.quota.windows[1].reset = data.clock
  assert.equal(quotaState(data.quota, data.clock).length, 1)
})

test('统计过期只隐藏相应数据，当前扣费缺失时单独标记累计范围', () => {
  const data = demoCodex()
  data.spend.amounts.day = null
  assert.match(report(data), /API 累计扣费/)
  data.spend.amounts.day = 0
  assert.match(report(data), /今日 API 扣费.*\$0.00/s)
  assert.equal(sample(data, 'week', data.clock + 220).row, null)
  assert.equal(sample(data, 'week', data.clock + 400).bill, null)
  assert.match(report(data, {}, data.clock + 100), /电脑采集离线/)
  const offline = report({ status: 'offline' })
  assert.doesNotMatch(offline, /运行中|API 累计扣费/)
})

test('会话名称正确转义，工具等待与停流分开，管理动作不出现在只读页面', () => {
  const data = demoCodex()
  data.activity.rows[0].label = '<img src=x onerror=alert(1)>'
  data.alerts = [{ label: '子会话', last: data.clock - 120, stage: 'headers', managed: false }]
  const html = report(data, { active: true })
  assert.match(html, /&lt;img/)
  assert.match(html, /工具执行中/)
  assert.match(html, /等待首个响应/)
  assert.doesNotMatch(html, /<img|已停止|停止并继续/)
})
