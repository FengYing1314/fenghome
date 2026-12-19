// Codex 使用管理员仪表盘。自动接续的设置和手动处理单条告警分开提交。
const periods = { day: '今日', week: '本周', month: '本月', all: '累计' }
const states = {
  running: '运行中',
  tool: '工具执行中',
  waiting: '待回复',
  stalled: '疑似卡住',
  done: '已完成',
  stopped: '已停止',
  failed: '出错',
  unknown: '状态未知',
}
const icon = (name) => '<ha-icon aria-hidden="true" icon="mdi:' + name + '"></ha-icon>'
const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const num = (v) => Number.isFinite(v) && v >= 0
const count = (v) => (num(v) ? v.toLocaleString('zh-CN') : '—')
const money = (v) =>
  num(v)
    ? v > 0 && v < 0.01
      ? '<$0.01'
      : '$' +
        v.toLocaleString('en-US', {
          maximumFractionDigits: 2,
          minimumFractionDigits: 2,
        })
    : '—'
const pct = (v) => (num(v) ? +v.toFixed(1) + '%' : '—')
const valid = (v, now, expiry) => num(v) && now >= v - 30 && now - v < expiry
const time = (ts, zone, date = false) =>
  num(ts)
    ? new Date(ts * 1000).toLocaleString('zh-CN', {
        timeZone: zone,
        ...(date ? { month: 'numeric', day: 'numeric' } : {}),
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—'
const age = (s) =>
  !num(s)
    ? '—'
    : s < 60
      ? '刚刚'
      : s < 3600
        ? Math.floor(s / 60) + ' 分钟前'
        : s < 86400
          ? Math.floor(s / 3600) + ' 小时前'
          : Math.floor(s / 86400) + ' 天前'
const sources = { openai: 'OpenAI', gateway: '枫莹 API', cloudflare: 'Cloudflare', unknown: '未识别渠道' }
const source = (key) => (Object.hasOwn(sources, key) ? sources[key] : esc(key || '其他'))
const compact = (v) =>
  !num(v)
    ? '—'
    : v >= 1e8
      ? +(v / 1e8).toFixed(2) + ' 亿'
      : v >= 1e4
        ? +(v / 1e4).toFixed(2) + ' 万'
        : count(v)
const metric = (label, value, cls = '') =>
  '<div class="cx-value ' + cls + '"><span>' + label + '</span><strong>' + value + '</strong></div>'
const heading = (glyph, title, extra = '') =>
  '<div class="cx-heading"><h2>' + icon(glyph) + title + '</h2>' + extra + '</div>'
const bar = (share) =>
  '<div class="cx-bar" aria-hidden="true"><i style="width:' +
  (num(share) ? Math.min(100, share) : 0) +
  '%"></i></div>'
const note = (text) => '<p class="cx-note">' + text + '</p>'
const badge = (text, color = '') => '<span class="cx-badge ' + color + '">' + text + '</span>'
const periodControl = (selected) =>
  '<div class="cx-tabs" role="group" aria-label="统计周期">' +
  Object.entries(periods)
    .map(
      ([key, name]) =>
        '<button data-cx="period" data-value="' +
        key +
        '" aria-pressed="' +
        (selected === key) +
        '">' +
        name +
        '</button>',
    )
    .join('') +
  '</div>'

export function quotaState(data, now) {
  if (!valid(data?.asof, now, 900)) return []
  return (data.windows || [])
    .filter((w) => num(w.used) && w.used <= 100 && w.seconds > 0 && (w.reset == null || w.reset > now))
    .map((w) => ({
      name:
        w.seconds === 604800
          ? '周额度'
          : w.seconds >= 86400
            ? w.seconds / 86400 + ' 天'
            : w.seconds / 3600 + ' 小时',
      left: 100 - w.used,
      reset: w.reset,
    }))
}

const autoEntity = 'input_boolean.codex_auto_resume'
const autoSwitch =
  '<button type="button" class="toggle cx-auto" data-cx="auto" role="switch" aria-checked="false" ' +
  'aria-label="自动停止并继续" aria-describedby="cx-auto-note" disabled>' +
  '<span><b>自动停止并继续</b><small id="cx-auto-note"></small></span><i aria-hidden="true"></i></button>'

// 设置由 HA 保存。即使电脑暂时离线也可以关掉开关。
export function syncAutoResume(panel) {
  const button = panel.root.querySelector('.cx-auto')
  if (!button) return
  const state = panel.hass.states[autoEntity]?.state
  const enabled = state === 'on'
  const ready = enabled || state === 'off'
  const pending = panel.busy.has(autoEntity)
  const data = panel.cxData
  const linked = data?.status === 'online' && data.auto_ready === true && valid(data.clock, Date.now() / 1000, 70)
  const note = button.querySelector('small')
  const message = !ready ? '开关不可用' : pending ? '等待确认…'
    : enabled && !linked ? '暂不可用 · 等待电脑连接'
    : (data?.auto_workers === true ? '' : '仅主会话 · ') + '停滞 5 分钟后尝试一次'
  if (note.textContent !== message) note.textContent = message
  note.classList.toggle('warn', !ready || (enabled && !linked))
  button.setAttribute('aria-checked', String(enabled))
  button.setAttribute('aria-busy', String(pending))
  button.disabled = !ready || pending || !panel.hass.user?.is_admin
}

function setAutoResume(panel) {
  if (panel.config?.path !== 'codex' || !panel.hass.user?.is_admin || panel.busy.has(autoEntity)) return
  const state = panel.hass.states[autoEntity]?.state
  if (!['on', 'off'].includes(state)) return
  const next = state === 'on' ? 'off' : 'on'
  return panel.sendRequest(autoEntity, '自动停止并继续', {
    domain: 'input_boolean',
    service: 'turn_' + next,
    data: { entity_id: autoEntity },
    matches: (current) => current.state === next,
  })
}

const canContinue = (data, alert, now) =>
  data?.status === 'online' &&
  valid(data.clock, now, 60) &&
  alert?.managed === true && alert.worker !== true &&
  typeof alert.id === 'string' &&
  /^[a-f0-9]{24}$/.test(alert.id)

function alertAction(data, alert, now, requests) {
  if (alert.worker === true) return '<small>请在父会话处理</small>'
  if (!canContinue(data, alert, now)) return '<small>此会话需在桌面处理</small>'
  const status = requests?.get(alert.id)
  const text = status === 'sent' ? '已提交' : status === 'pending' ? '提交中…' : '停止并继续'
  return (
    '<small>' +
    (status === 'sent' ? '请留意通知和会话状态' : '仅停止本轮，在原会话继续') +
    '</small><button class="done cx-continue" type="button" data-cx="continue" data-id="' +
    alert.id +
    '" aria-label="' + text + ' · ' + esc(alert.label) + '"' +
    (status ? ' disabled' : '') +
    '>' + text + '</button>'
  )
}

function overview(data, now, zone, requests) {
  const a = data.activity
  const stale = !valid(a?.asof, now, 60)
  const status = stale
    ? badge('采集超时', 'warn')
    : a.desktop === false
      ? badge('未检测到桌面', 'warn')
      : badge('桌面在线')
  const alerts = data.alerts || []
  const wait = alerts
    .map(
      (s) =>
        '<div class="cx-alert"><p><b>' +
        esc(s.label) +
        '</b><span>' +
        (s.stage === 'headers' ? '等待首个响应' : '响应流停滞') +
        (num(s.last) ? ' · ' + Math.floor((now - s.last) / 60) + ' 分钟' : '') +
        '</span></p>' +
        alertAction(data, s, now, requests) +
        '</div>',
    )
    .join('')
  const windows = quotaState(data.quota, now)
  const ring = windows
    .map(
      (w) =>
        '<div class="cx-quota' +
        (w.left <= 10 ? ' warn' : '') +
        '"><div><span>' +
        esc(w.name) +
        '</span><strong>' +
        pct(w.left) +
        '</strong><small>剩余</small></div>' +
        bar(w.left) +
        (w.reset ? '<small>' + time(w.reset, zone, true) + ' 重置</small>' : '') +
        '</div>',
    )
    .join('')
  return (
    '<div class="cx-head-grid"><section class="panel cx-status">' +
    heading('console', '当前会话', status) +
    '<div class="cx-counters">' +
    metric('运行中', count(stale ? null : a.running), 'primary') +
    metric('待回复', count(stale ? null : a.waiting)) +
    metric('疑似卡住', count(alerts.length), alerts.length ? 'warn' : '') +
    '</div>' +
    autoSwitch +
    '</section><section class="panel cx-allowance">' +
    heading(
      'gauge',
      '官方额度',
      windows.length ? '<small>' + age(now - data.quota.asof) + '更新</small>' : '',
    ) +
    '<div class="cx-quotas">' +
    (ring || note(data.quota ? '额度记录已过期，等待桌面刷新' : '暂无官方额度数据')) +
    '</div></section></div>' +
    (wait
      ? '<section class="panel cx-alerts">' +
        heading('alert-circle-outline', '需要关注') +
        wait +
        '</section>'
      : '')
  )
}

export function sample(data, period, now) {
  const bill = valid(data.spend?.asof, now, 360) ? data.spend : null
  const usage = valid(data.usage?.asof, now, 210) && data.usage.since ? data.usage : null
  return { bill, usage, row: usage?.periods?.[period] || null }
}

// 先累计分子分母。极低但非零的比例不显示成 0%。
function proportion(part, total) {
  if (!num(total) || total === 0 || !num(part) || part > total) return '—'
  const rate = (part * 100) / total
  if (rate > 0 && rate < 0.1) return '&lt;0.1%'
  if (rate > 99.9 && rate < 100) return '&gt;99.9%'
  return pct(rate)
}
export const cacheHit = (input, cached) => proportion(cached, input)

function duration(ms, samples) {
  if (!num(ms) || !num(samples) || samples === 0) return '—'
  const mean = ms / samples
  if (mean < 1000) return (mean > 0 && mean < 1 ? '&lt;1' : Math.round(mean)) + ' <small>ms</small>'
  return +(mean / 1000).toFixed(2) + ' <small>s</small>'
}

function uncached(r) {
  return num(r?.cache_input) && r.cache_input > 0 && num(r.cached) && r.cached <= r.cache_input
    ? count(r.cache_input - r.cached)
    : '—'
}
export function outputSpeed(tokens, duration) {
  if (!num(tokens) || tokens === 0 || !num(duration) || duration < 500) return '—'
  const rate = (tokens * 1000) / duration
  return (
    (rate < 0.1
      ? '&lt;0.1'
      : rate.toLocaleString('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })) +
    ' <small>tok/s</small>'
  )
}

function totals(data, period, now) {
  const { bill, usage, row } = sample(data, period, now)
  const current = bill?.amounts?.[period]
  const fallback = !num(current) && num(bill?.amounts?.all) && period !== 'all'
  const fee = fallback ? bill.amounts.all : current
  const title = '枫莹 API ' + (fallback ? '累计' : periods[period]) + '扣费'
  const detail =
    metric('活跃会话', count(row?.threads)) +
    metric('采样次数', count(row?.calls)) +
    metric('测速样本', num(row?.timed_calls) ? count(row.timed_calls) + ' 条' : '—') +
    metric('总 Token', count(row?.total)) +
    metric('输入', count(row?.input)) +
    metric('已报告缓存的输入', count(row?.cache_input)) +
    metric('其中缓存', row?.cache_input > 0 ? count(row?.cached) : '—') +
    metric('未缓存输入', uncached(row)) +
    metric('输出', count(row?.output)) +
    metric('其中推理', count(row?.reasoning)) +
    metric('枫莹密钥余额', bill?.limited === false ? '不限额' : money(bill?.balance))
  const explain = [
    usage
      ? '本机记录始于 ' + esc(usage.since) + '，按本地日期统计。缓存包含在输入中，推理包含在输出中。'
      : '本机用量还未更新。',
    '正文速度用正文 Token 总数除以输出总秒数，只计有完整计数且持续至少 0.5 秒的回复。缓存命中率只统计上报了缓存量的输入。',
    '首 Token 延迟从发出请求算到首段可见正文开始，含思考时间。可观测的请求连续 120 秒无进展或明确超时，计入超时率。每次重试单独采样。',
    '采样次数统计新增 Token 的记录。渠道按 Codex 的提供商入口划分。扣费仅统计枫莹 API 密钥，可能含其他程序的请求。',
    fallback ? '本周期扣费记录不全，当前展示密钥累计。' : '',
  ].filter(Boolean).map(note).join('')
  return (
    '<section class="panel cx-usage">' +
    heading('chart-box-outline', '使用情况', periodControl(period)) +
    '<div class="cx-kpis">' +
    metric('总 Token', compact(row?.total), 'primary') +
    metric('正文输出速度', outputSpeed(row?.timed_output, row?.timed_ms), 'cx-speed') +
    metric('缓存命中率', cacheHit(row?.cache_input, row?.cached)) +
    metric(title, money(fee), 'cost') +
    '</div>' +
    (!row ? note('用量未就绪，正在等待桌面采集。') : '') +
    '<details data-section="meter"><summary>用量明细' +
    icon('chevron-down') +
    '</summary>' +
    '<div class="cx-detail-grid">' +
    detail +
    '</div>' +
    explain +
    '</details></section>'
  )
}

const channelLabels = ['首 Token 延迟', '正文速度', '缓存命中率', '超时率']

function channelRow(r, zone) {
  const stats = [
    duration(r.ttft_ms, r.ttft_calls),
    outputSpeed(r.timed_output, r.timed_ms),
    cacheHit(r.cache_input, r.cached),
    proportion(r.timeouts, r.requests),
  ]
  const cells = stats.map((value, i) =>
    '<span class="cx-indicator"><small>' + channelLabels[i] + '</small><strong>' + value + '</strong></span>'
  ).join('')
  const recent = num(r.last10_calls) && r.last10_calls > 0
  const observed = num(r.observed_since) && r.observed_since > 0
    ? '观测自 ' + time(r.observed_since, zone, true)
    : '暂无请求观测'
  return (
    '<details class="cx-channel" data-section="channel-' + esc(r.provider) + '">' +
    '<summary><b>' + source(r.provider) + '</b>' + cells + icon('chevron-down') + '</summary>' +
    '<div class="cx-channel-body"><div class="cx-detail-grid">' +
    metric('首 Token 样本', count(r.ttft_calls)) +
    metric('正文测速样本', count(r.timed_calls)) +
    metric(
      recent ? '近 ' + count(r.last10_calls) + ' 条正文速度' : '近期正文速度',
      recent ? outputSpeed(r.last10_output, r.last10_ms) : '—',
      'cx-speed',
    ) +
    metric('成功请求平均耗时', duration(r.elapsed_ms, r.elapsed_calls)) +
    metric('总输入', count(r.input)) +
    metric('已报告缓存的输入', count(r.cache_input)) +
    metric('其中缓存', r.cache_input > 0 ? count(r.cached) : '—') +
    metric('未缓存输入', uncached(r)) +
    metric('观测请求', count(r.requests)) +
    metric('超时请求', r.requests > 0 ? count(r.timeouts) : '—') +
    metric('触发重试', r.requests > 0 ? count(r.retries) : '—') +
    metric('重试率', proportion(r.retries, r.requests)) +
    '</div><small>' + observed + '</small></div></details>'
  )
}

function channels(row, period, zone) {
  const items = row?.channels || []
  return (
    '<section class="panel cx-channels">' +
    heading('chart-line', '渠道表现', '<small>' + periods[period] + '</small>') +
    (items.length
      ? '<div class="cx-channel-head" aria-hidden="true"><span>渠道</span>' +
        channelLabels.map((label) => '<span>' + label + '</span>').join('') + '</div>' +
        items.map((r) => channelRow(r, zone)).join('')
      : note('本周期暂无渠道数据')) +
    '</section>'
  )
}

function recentReply(r, zone) {
  if (r.paired !== true || !num(r.sample_at) || !r.sample_at) return note('暂无可测速的回复')
  return (
    '<div class="cx-reply"><span>最近一次可测速回复</span><small>' + time(r.sample_at, zone, true) +
    '</small></div><div class="cx-session-rates">' +
    metric('首 Token 延迟', duration(r.last_ttft_ms, 1)) +
    metric('正文速度', outputSpeed(r.last_output, r.last_ms), 'cx-speed') +
    metric('缓存命中率', cacheHit(r.last_input, r.last_cached)) +
    '</div>'
  )
}

const sessionGroup = (r) =>
  r.stage === 'stalled' ? 0 : ['running', 'tool', 'waiting'].includes(r.stage) ? 1 : 2

function sessions(data, onlyActive, now, zone) {
  const a = valid(data.activity?.asof, now, 60) ? data.activity : null
  const list = (a?.rows || [])
    .filter((r) => !onlyActive || sessionGroup(r) < 2)
    .sort((x, y) => sessionGroup(x) - sessionGroup(y))
  const filter =
    '<button class="cx-filter" data-cx="active" aria-pressed="' +
    !!onlyActive +
    '">' +
    icon(onlyActive ? 'check' : 'filter-variant') +
    '只看进行中</button>'
  const rows = list
    .map((r) => {
      const group = sessionGroup(r)
      const level =
        { running: 'live', tool: 'live', waiting: 'warn', stalled: 'warn', failed: 'error' }[r.stage] || ''
      const ratio = num(r.context) && num(r.window) && r.window > 0 ? (r.context / r.window) * 100 : null
      const ctx = num(ratio)
        ? '<div class="cx-context"><div><span>上下文 ' +
          pct(ratio) +
          '</span><small>' +
          compact(r.context) +
          ' / ' +
          compact(r.window) +
          '</small></div>' +
          bar(ratio) +
          '</div>'
        : ''
      const stamp = time(r.last, zone, now - r.last >= 86400)
      const elapsed = group < 2 ? age(now - r.last) : stamp
      const effort =
        { low: '低', medium: '中', high: '高', xhigh: '超高', max: '最高', ultra: '极高' }[r.effort] ||
        esc(r.effort)
      return (
        '<details class="cx-session" data-group="' +
        group +
        '" data-section="s-' +
        esc(r.key) +
        '"><summary><i class="cx-symbol ' +
        level +
        '">' +
        icon(r.worker ? 'source-branch' : 'console-line') +
        '</i><span class="cx-label"><b>' +
        esc(r.label) +
        '</b><small>' +
        source(r.provider) +
        ' · ' +
        esc(r.model || '模型未知') +
        '</small></span><span class="cx-end ' +
        level +
        '"><span>' +
        (states[r.stage] || '状态未知') +
        '</span><small>' +
        elapsed +
        '</small></span>' +
        icon('chevron-down') +
        '</summary><div class="cx-session-info">' +
        (effort ? '<div>推理强度 ' + effort + '</div>' : '') +
        '<small>开始 ' +
        time(r.started, zone, true) +
        ' · 最近活动 ' +
        time(r.last, zone, true) +
        '</small>' +
        recentReply(r, zone) +
        ctx +
        '</div></details>'
      )
    })
    .join('')
  return (
    '<section class="panel cx-sessions">' +
    heading('view-list-outline', '近期会话', filter) +
    (rows || note(!a ? '暂无会话记录' : onlyActive ? '暂无进行中的会话' : '当前没有近期会话')) +
    (a && a.workers ? note('进行中的子会话 ' + count(a.workers) + ' 个') : '') +
    '</section>'
  )
}

const dayText = (d) => d.date.slice(5).replace('-', '/')
const headline = (day) =>
  '<span>' +
  esc(dayText(day)) +
  '</span><b>' +
  compact(day.total) +
  ' Token</b><span>' +
  count(day.calls) +
  ' 次</span>'

function trend(usage, selected) {
  const days = usage?.days || []
  const max = Math.max(1, ...days.map((d) => d.total || 0))
  const current = days.find((d) => d.date === selected) || days.at(-1)
  if (!current) return ''
  const chart = days
    .map((d) => {
      const ratio = num(d.total) ? d.total / max : 0
      return (
        '<i class="' +
        (current === d ? 'selected' : '') +
        '" style="height:' +
        (ratio ? Math.max(3, ratio * 100) : 0) +
        '%" ' +
        (!num(d.total) ? 'hidden' : '') +
        '></i>'
      )
    })
    .join('')
  const axis = [days[0], days[Math.floor((days.length - 1) / 2)], days.at(-1)]
  return (
    '<section class="panel cx-trend">' +
    heading('chart-timeline-variant', '近 14 天') +
    '<div class="cx-chart">' +
    chart +
    '<input type="range" data-cx="date" aria-label="选择日期" min="0" max="' +
    (days.length - 1) +
    '" value="' +
    days.indexOf(current) +
    '" aria-valuetext="' +
    esc(dayText(current)) +
    ' · ' +
    count(current.total) +
    ' Token"></div><div class="cx-axis">' +
    axis.map((d) => '<span>' + esc(dayText(d)) + '</span>').join('') +
    '</div>' +
    '<div class="cx-date" aria-live="polite">' +
    headline(current) +
    '</div></section>'
  )
}

export function slideCodex(panel, slider) {
  if (slider?.dataset?.cx !== 'date') return
  const day = panel.cxData?.usage?.days?.[slider.valueAsNumber]
  if (!day) return
  const state = (panel.cxState ||= {})
  state.date = day.date
  const chart = slider.closest('.cx-trend')
  chart
    .querySelectorAll('.cx-chart i')
    .forEach((col, i) => col.classList.toggle('selected', i === slider.valueAsNumber))
  slider.setAttribute('aria-valuetext', dayText(day) + ' · ' + count(day.total) + ' Token')
  chart.querySelector('.cx-date').innerHTML = headline(day)
}

function models(row, period) {
  const groups = (row?.models || []).slice().sort((a, b) => b.total - a.total)
  const render = (r) => {
    const share = row.total > 0 ? (r.total / row.total) * 100 : 0
    return (
      '<div class="cx-model"><div><b>' +
      esc(r.model || '未标注模型') +
      '</b><span>' +
      pct(share) +
      '</span></div>' +
      bar(share) +
      '<div><small>' +
      source(r.provider) +
      ' · ' +
      count(r.calls) +
      ' 次</small><small>' +
      compact(r.total) +
      ' Token</small></div><div class="cx-model-rates"><span>正文 ' +
      outputSpeed(r.timed_output, r.timed_ms) +
      '</span><span>缓存命中 ' +
      cacheHit(r.cache_input, r.cached) +
      '</span></div></div>'
    )
  }
  return (
    '<section class="panel cx-models">' +
    heading('layers-outline', '模型分布', '<small>' + periods[period] + '</small>') +
    (groups.length ? groups.slice(0, 4).map(render).join('') : note('本周期暂无模型用量')) +
    (groups.length > 4
      ? '<details data-section="models"><summary>其余 ' +
        (groups.length - 4) +
        ' 项' +
        icon('chevron-down') +
        '</summary>' +
        groups.slice(4).map(render).join('') +
        '</details>'
      : '') +
    '</section>'
  )
}

export function report(data, state = {}, now = Date.now() / 1000, zone = 'Asia/Singapore') {
  if (data?.status !== 'online' || !valid(data.clock, now, 70))
    return (
      '<section class="panel cx-empty">' +
      icon('lan-disconnect') +
      '<h2>电脑采集离线</h2>' +
      note('暂时无法获取当前状态，连接恢复后会自动更新。') +
      autoSwitch +
      '</section>'
    )
  const period = Object.hasOwn(periods, state.period) ? state.period : 'day'
  const { usage, row } = sample(data, period, now)
  return (
    overview(data, now, zone, state.requests) +
    totals(data, period, now) +
    channels(row, period, zone) +
    '<div class="cx-columns">' +
    sessions(data, state.active, now, zone) +
    '<div class="cx-side">' +
    trend(usage, state.date) +
    models(row, period) +
    '</div></div>' +
    '<div class="cx-footer"><span>采集于 ' +
    time(data.clock, zone) +
    '</span><span>直连监测</span></div>'
  )
}

// 保持同一会话的展开控件和焦点。活跃组内按首次出现的顺序显示，避免随上报时间跳位。
function updateSessions(card, fresh) {
  const current = new Map([...card.querySelectorAll('details')].map((el) => [el.dataset.section, el]))
  const incoming = [...fresh.querySelectorAll('details')]
  const ids = new Set(incoming.map((el) => el.dataset.section))
  for (const [key, el] of current) if (!ids.has(key)) el.remove()
  for (const note of card.querySelectorAll(':scope > .cx-note')) note.remove()
  const filter = card.querySelector('.cx-filter')
  const wanted = fresh.querySelector('.cx-filter')
  if (filter.getAttribute('aria-pressed') !== wanted.getAttribute('aria-pressed'))
    filter.replaceWith(wanted)
  for (const row of incoming) {
    const old = current.get(row.dataset.section)
    if (!old) {
      card.append(row)
      continue
    }
    old.dataset.group = row.dataset.group
    for (const sel of ['.cx-symbol', '.cx-label', '.cx-end', '.cx-session-info']) {
      const before = old.querySelector(sel),
        after = row.querySelector(sel)
      if (!before.isEqualNode(after)) before.replaceWith(after)
    }
  }
  const ordered = [...card.querySelectorAll('details')].sort((a, b) => a.dataset.group - b.dataset.group)
  let next = card.querySelector('details')
  for (const row of ordered) {
    if (row === next) next = row.nextElementSibling
    else if (card.moveBefore) card.moveBefore(row, next)
    else card.insertBefore(row, next)
  }
  card.append(...fresh.querySelectorAll(':scope > .cx-note'))
}

// 以渠道标识匹配，更新时间范围或快照时不把展开状态移到别的渠道。
function updateChannels(card, fresh) {
  const current = new Map([...card.querySelectorAll('details')].map((el) => [el.dataset.section, el]))
  const incoming = [...fresh.querySelectorAll('details')]
  if (!current.size || !incoming.length) {
    if (!card.isEqualNode(fresh)) card.replaceWith(fresh)
    return
  }
  card.querySelector('.cx-heading small').textContent = fresh.querySelector('.cx-heading small').textContent
  for (const row of incoming) {
    const old = current.get(row.dataset.section)
    if (!old) {
      card.append(row)
      continue
    }
    current.delete(row.dataset.section)
    const summary = old.querySelector('summary')
    const next = row.querySelector('summary')
    if (!summary.isEqualNode(next)) summary.replaceChildren(...next.childNodes)
    if (!old.lastElementChild.isEqualNode(row.lastElementChild))
      old.lastElementChild.replaceWith(row.lastElementChild)
  }
  for (const el of current.values()) el.remove()
}

function paint(panel) {
  const root = panel.root.querySelector('.cx-root')
  if (!root || !panel.cxData) return
  const template = document.createElement('template')
  template.innerHTML = report(panel.cxData, panel.cxState, Date.now() / 1000, panel.hass.config?.time_zone)
  const next = template.content
  if (!root.querySelector('.cx-sessions') || !next.querySelector('.cx-sessions')) {
    root.replaceChildren(next)
    syncAutoResume(panel)
    return
  }
  syncAutoResume(panel)
  for (const sel of ['.cx-status .cx-heading', '.cx-counters', '.cx-allowance', '.cx-footer']) {
    const el = root.querySelector(sel),
      fresh = next.querySelector(sel)
    if (!el.isEqualNode(fresh)) el.replaceWith(fresh)
  }
  const alert = root.querySelector('.cx-alerts'),
    warning = next.querySelector('.cx-alerts')
  if (!warning) alert?.remove()
  else if (!alert) root.querySelector('.cx-usage').before(warning)
  else if (!alert.isEqualNode(warning)) alert.replaceWith(warning)
  updateChannels(root.querySelector('.cx-channels'), next.querySelector('.cx-channels'))
  updateSessions(root.querySelector('.cx-sessions'), next.querySelector('.cx-sessions'))
  for (const tab of root.querySelectorAll('.cx-tabs button')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.value === (panel.cxState?.period || 'day')))
  }
  for (const sel of ['.cx-kpis', '.cx-usage details', '.cx-trend', '.cx-models']) {
    const el = root.querySelector(sel),
      fresh = next.querySelector(sel)
    if (!fresh) {
      el?.remove()
      continue
    }
    if (!el) {
      root.querySelector('.cx-side').prepend(fresh)
      continue
    }
    if (el.open) fresh.open = true
    if (el.querySelector('details[open]')) fresh.querySelector('details')?.setAttribute('open', '')
    if (el.isEqualNode(fresh)) continue
    const focus = el.contains(panel.root.activeElement)
    const slider = el.querySelector('input')
    if (slider && fresh.querySelector('input')) {
      if (slider.matches(':active')) continue
      slider.value = fresh.querySelector('input').value
    }
    el.replaceWith(fresh)
    if (focus) fresh.querySelector('input,summary')?.focus({ preventScroll: true })
  }
  const oldNote = root.querySelector('.cx-usage > .cx-note')
  const newNote = next.querySelector('.cx-usage > .cx-note')
  if (!newNote) oldNote?.remove()
  else if (!oldNote) root.querySelector('.cx-usage details').before(newNote)
}

async function continueTurn(panel, id) {
  if (!panel.hass.user?.is_admin || panel.config?.path !== 'codex') return
  const data = panel.cxData
  const alert = data?.alerts?.find((item) => item.id === id)
  if (!canContinue(data, alert, Date.now() / 1000)) {
    panel.notice('告警状态已变化，请刷新后查看')
    paint(panel)
    return
  }
  const state = (panel.cxState ||= {})
  const requests = (state.requests ||= new Map())
  if (requests.has(id)) return
  requests.set(id, 'pending')
  paint(panel)
  try {
    await panel.hass.callWS({
      type: 'fire_event',
      event_type: 'feng_codex_continue',
      event_data: { id },
    })
    requests.set(id, 'sent')
    panel.notice('已提交')
  } catch {
    requests.delete(id)
    panel.notice('未确认提交，请刷新核对会话状态')
  }
  paint(panel)
}

export function changeCodex(panel, btn) {
  if (btn.dataset.cx === 'refresh') return refreshCodex(panel, true)
  if (btn.dataset.cx === 'auto') return setAutoResume(panel)
  if (btn.dataset.cx === 'continue') return continueTurn(panel, btn.dataset.id)
  const state = (panel.cxState ||= {})
  const key = btn.dataset.cx
  if (key === 'date') return
  if (key === 'active') state.active = !state.active
  else if (key === 'period') state[key] = btn.dataset.value
  paint(panel)
}

export async function refreshCodex(panel, manual = false) {
  const root = panel.root.querySelector('.cx-root')
  if (!root || !panel.isConnected || document.hidden || panel.config?.path !== 'codex') return
  if (!panel.hass.user?.is_admin) {
    panel.cxData = null
    root.textContent = '仅管理员可查看 Codex。'
    return
  }
  if (panel.cxFetching === root || root.querySelector('.cx-chart input:active')) return
  panel.cxFetching = root
  const btn = panel.root.querySelector('.cx-refresh')
  btn?.setAttribute('aria-busy', 'true')
  const connection = panel.hass.connection
  try {
    const response = await panel.hass.callWS({ type: 'feng_containers/codex' })
    if (
      !panel.isConnected ||
      !root.isConnected ||
      connection !== panel.hass.connection ||
      !panel.hass.user?.is_admin
    )
      return
    if (!response || response.error) throw Error()
    const requests = panel.cxState?.requests
    if (requests && response.status === 'online')
      for (const [id, status] of requests)
        if (status === 'sent' && !response.alerts?.some((row) => row.id === id)) requests.delete(id)
    panel.cxData = response
    paint(panel)
    if (manual && response.status === 'online') panel.notice('已读取最新快照')
  } catch {
    if (root.isConnected) {
      panel.cxData = null
      root.innerHTML = '<section class="panel cx-empty">暂时无法读取 Codex，请稍后刷新。</section>'
    }
  } finally {
    if (panel.cxFetching === root) panel.cxFetching = null
    btn?.removeAttribute('aria-busy')
  }
}
