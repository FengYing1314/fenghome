import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quotaState, sample, report, cacheHit, outputSpeed } from './codex.js'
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
  assert.match(report(data), /枫莹 API 累计扣费/)
  data.spend.amounts.day = 0
  assert.match(report(data), /枫莹 API 今日扣费.*\$0.00/s)
  assert.equal(sample(data, 'week', data.clock + 220).row, null)
  assert.equal(sample(data, 'week', data.clock + 400).bill, null)
  assert.match(report(data, {}, data.clock + 100), /电脑采集离线/)
  const offline = report({ status: 'offline' })
  assert.doesNotMatch(offline, /运行中|API 累计扣费/)
})

test('会话名称正确转义，混合告警分别提示手机或桌面处理，面板保持只读', () => {
  const data = demoCodex()
  data.activity.rows[0].label = '<img src=x onerror=alert(1)>'
  data.alerts.push({ label: '子会话', last: data.clock - 120, stage: 'stream', managed: false })
  const html = report(data, { active: true })
  assert.match(html, /&lt;img/)
  assert.match(html, /工具执行中/)
  const alerts = [...html.matchAll(/<div class="cx-alert">.*?<\/div>/g)].map(([row]) => row)
  assert.equal(alerts.length, 2)
  assert.match(alerts[0], /Cloudflare.*等待首个响应.*在手机通知中选择「停止并继续」/)
  assert.match(alerts[1], /子会话.*响应流停滞.*请在桌面处理/)
  assert.doesNotMatch(alerts.join(''), /<button|data-cx=/)
  assert.match(html, /直连监测/)
  assert.doesNotMatch(html, /<img|已停止|转发|网关/)
})

test('缺少明确的手机操作能力时只提示桌面处理', () => {
  const data = demoCodex()
  for (const managed of [false, null, undefined, 'true', 1]) {
    data.alerts[0].managed = managed
    const html = report(data)
    assert.match(html, /请在桌面处理/)
    assert.doesNotMatch(html, /停止并继续/)
  }
})

test('进行中列表置顶疑似卡住的会话，折叠时显示渠道并转义新增渠道', () => {
  const data = demoCodex()
  data.activity.rows[2].provider = 'other<test>'
  const html = report(data, { active: true })
  const rows = [...html.matchAll(/<details class="cx-session".*?<\/summary>/g)].map(([row]) => row)
  assert.equal(rows.length, 4)
  assert.match(rows[0], /Cloudflare.*cx-end warn.*疑似卡住/)
  assert.match(rows[1], /OpenAI/)
  assert.match(rows[2], /枫莹 API/)
  assert.match(rows[3], /other&lt;test&gt;/)
})

test('正文速度按耗时加权，缓存只按输入计算，未测与零命中分开', () => {
  assert.equal(cacheHit(1000, 0), '0%')
  assert.equal(cacheHit(1000, 833), '83.3%')
  for (const bad of [
    [0, 0],
    [100, null],
    [10, 11],
    [-1, 0],
  ])
    assert.equal(cacheHit(...bad), '—')
  assert.match(outputSpeed(200, 5000), /^40.0 /)
  for (const bad of [
    [200, 0],
    [3, 499],
    [null, 1000],
    [1, null],
  ])
    assert.equal(outputSpeed(...bad), '—')
  const data = demoCodex()
  data.usage.periods.week.cached = 0
  data.usage.periods.week.timed_ms = null
  assert.match(report(data), /正文输出速度.*50.4.*缓存命中率.*70%/s)
  assert.match(report(data, { period: 'week' }), /正文输出速度.*?—.*缓存命中率.*?0%/s)
  assert.match(report(data), /最近正文速度.*最近输入命中率.*91.5%/s)
  assert.match(report(data), /缓存命中 75%/)
})
