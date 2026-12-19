import { test } from 'node:test'
import assert from 'node:assert/strict'
import { quotaState, sample, report, cacheHit, outputSpeed, changeCodex } from './codex.js'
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

test('会话名称正确转义，混合告警只给可恢复的会话显示按钮', () => {
  const data = demoCodex()
  data.activity.rows[0].label = '<img src=x onerror=alert(1)>'
  data.alerts.push({ label: '子会话', last: data.clock - 120, stage: 'stream', worker: true, managed: false })
  const html = report(data, { active: true })
  assert.match(html, /&lt;img/)
  assert.match(html, /工具执行中/)
  const alerts = [...html.matchAll(/<div class="cx-alert">.*?<\/div>/g)].map(([row]) => row)
  assert.equal(alerts.length, 2)
  assert.match(alerts[0], /Cloudflare.*等待首个响应.*仅停止本轮，在原会话继续.*>停止并继续<\/button>/)
  assert.match(alerts[1], /子会话.*响应流停滞.*请在父会话处理/)
  assert.doesNotMatch(alerts[1], /<button|data-cx=/)
  assert.match(html, /直连监测/)
  assert.doesNotMatch(html, /<img|已停止|转发|网关/)
})

test('缺少明确授权、告警编号无效或快照过期时不给出操作', () => {
  const data = demoCodex()
  for (const managed of [false, null, undefined, 'true', 1]) {
    data.alerts[0].managed = managed
    const html = report(data)
    assert.match(html, /需在桌面处理/)
    assert.doesNotMatch(html, /data-cx="continue"/)
  }
  data.alerts[0].managed = true
  data.alerts[0].worker = true
  assert.doesNotMatch(report(data), /data-cx="continue"/)
  data.alerts[0].worker = false
  assert.doesNotMatch(report(data, {}, data.clock + 61), /data-cx="continue"/)
  for (const id of [undefined, 'a'.repeat(25), 'A'.repeat(24), 'g'.repeat(24), 'bad" id']) {
    data.alerts[0].id = id
    assert.doesNotMatch(report(data), /data-cx="continue"/)
  }
})

test('逐条复核管理员、时效与当前告警，同一条等待和已提交期间只发一次，失败可重试', async () => {
  const data = demoCodex()
  const [alert] = data.alerts
  const calls = []
  const notices = []
  const panel = {
    cxData: data,
    config: { path: 'codex' },
    root: { querySelector: () => null },
    hass: { user: { is_admin: false }, callWS: async (event) => calls.push(event) },
    notice: (value) => notices.push(value),
  }
  const click = (id) => changeCodex(panel, { dataset: { cx: 'continue', id } })
  const second = 'a'.repeat(24)
  await click(alert.id)
  panel.hass.user.is_admin = true
  await click(second)
  data.clock -= 70
  await click(alert.id)
  data.clock += 70
  alert.managed = false
  await click(alert.id)
  assert.equal(calls.length, 0)
  alert.managed = true
  const pending = click(alert.id)
  assert.match(report(data, panel.cxState), /disabled>提交中/)
  await click(alert.id)
  await pending
  await click(alert.id)
  assert.deepEqual(calls, [{ type: 'fire_event', event_type: 'feng_codex_continue', event_data: { id: alert.id } }])
  assert.match(report(data, panel.cxState), /disabled>已提交/)
  assert.equal(notices.at(-1), '已提交')
  data.alerts.push({ ...alert, id: second })
  panel.hass.callWS = async () => { throw Error() }
  await click(second)
  assert.match(notices.at(-1), /未确认提交/)
  panel.hass.callWS = async (event) => calls.push(event)
  await click(second)
  assert.equal(calls[1].event_data.id, second)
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
  assert.equal(cacheHit(10000, 1), '&lt;0.1%')
  assert.equal(cacheHit(10000, 9999), '&gt;99.9%')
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
  assert.match(report(data), /最近一次可测速回复.*首 Token 延迟.*正文速度.*缓存命中率.*91.5%/s)
  assert.match(report(data), /缓存命中 75%/)
  data.usage.periods.day.cache_input = 10000000
  data.usage.periods.day.models[0].cache_input = 6000000
  assert.match(report(data), /缓存命中率<\/span><strong>85.4%/)
  assert.match(report(data), /缓存命中 87.5%/)
})

test('自动停止并继续只提交明确目标值，交给 HA 回报确认，缺少权限、状态或正在处理时不发送', async () => {
  const id = 'input_boolean.codex_auto_resume'
  const calls = []
  const panel = {
    config: { path: 'codex' },
    busy: new Set(),
    hass: { user: { is_admin: true }, states: {} },
    sendRequest: (key, label, request) => calls.push({ key, label, ...request }),
  }
  const click = () => changeCodex(panel, { dataset: { cx: 'auto' } })
  click()
  panel.hass.states[id] = { state: 'unavailable' }
  click()
  panel.hass.states[id].state = 'off'
  panel.busy.add(id)
  click()
  panel.busy.clear()
  panel.hass.user.is_admin = false
  click()
  panel.hass.user.is_admin = true
  panel.config.path = 'ops'
  click()
  assert.equal(calls.length, 0)
  panel.config.path = 'codex'
  for (const next of ['on', 'off']) {
    click()
    const request = calls.pop()
    assert.equal(request.key, id)
    assert.equal(request.domain, 'input_boolean')
    assert.equal(request.service, 'turn_' + next)
    assert.deepEqual(request.data, { entity_id: id })
    assert.equal(request.matches(panel.hass.states[id]), false)
    panel.hass.states[id].state = next
    assert.equal(request.matches(panel.hass.states[id]), true)
  }
})

test('按渠道与周期展示延迟、速度、命中、超时及采样。缺失和零分开显示', () => {
  const data = demoCodex()
  const row = data.usage.periods.week
  const channel = () => report(data, { period: 'week' }).match(/<details class="cx-channel".*?<\/details>/s)[0]
    .replace(/<[^>]+>/g, '')
  assert.match(channel(), /OpenAI首 Token 延迟1.28 s正文速度48.0 tok\/s缓存命中率75%超时率0%/)
  assert.match(channel(), /近 10 条正文速度50.3 tok\/s成功请求平均耗时6.21 s/)
  const first = row.channels[0]
  Object.assign(first, {
    input: 2000, cache_input: 1000, cached: 110, ttft_ms: 900, ttft_calls: 2,
    requests: 4, timeouts: 1, retries: 2,
  })
  assert.match(channel(), /首 Token 延迟450 ms.*缓存命中率11%超时率25%.*未缓存输入890.*重试率50%/)
  Object.assign(first, { requests: 0, ttft_calls: 0, timeouts: 0, observed_since: null, cached: 0 })
  assert.match(channel(), /首 Token 延迟—正文速度48.0 tok\/s缓存命中率0%超时率—.*重试率—暂无请求观测/)
  Object.assign(first, { provider: 'new"><img>', cache_input: null })
  assert.match(channel(), /new&quot;&gt;&lt;img&gt;.*缓存命中率—/)
  delete row.channels
  assert.match(report(data, { period: 'week' }), /本周期暂无渠道数据/)
})

test('会话最近一次的三个指标共用一次采样。旧快照不拼接，缺失值不补零', () => {
  const data = demoCodex()
  const [r] = data.activity.rows
  data.activity.rows = [r]
  const detail = () => report(data).match(/<div class="cx-session-info">.*?<\/details>/s)[0]
    .replace(/<[^>]+>/g, '')
  assert.match(detail(), /最近一次可测速回复.*首 Token 延迟1.24 s正文速度46.0 tok\/s缓存命中率91.5%/)
  r.last_ttft_ms = null
  r.last_cached = null
  assert.match(detail(), /首 Token 延迟—正文速度46.0 tok\/s缓存命中率—/)
  r.last_cached = 0
  assert.match(detail(), /缓存命中率0%/)
  delete r.paired
  assert.doesNotMatch(detail(), /最近一次可测速回复|正文速度|缓存命中率/)
})
