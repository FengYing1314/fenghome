import { confirmDevice } from './picker.js'
import { canManage, memorySize, uptime } from './containers.js'

const periods = { day: '今日', week: '本周', month: '本月', all: '累计' }
const delivery = { weixin: '微信', local: '仅本地', original: '原会话或原渠道' }
const actions = { pause: '暂停', resume: '恢复', update: '编辑', run: '立即运行', delete: '删除' }
const errors = {
  invalid: '请检查任务内容和时间，单次任务必须在未来。',
  changed: '任务已在别处变更，请刷新任务列表后重试。',
  denied: '不支持此操作，请检查任务状态。',
  busy: '另一个操作正在进行，请稍后再试。',
}
const icon = (name) => '<ha-icon aria-hidden="true" icon="mdi:' + name + '"></ha-icon>'
const el = (root, sel) => root.querySelector(sel)
const write = (root, sel, text) => {
  const node = el(root, sel)
  if (node.textContent !== text) node.textContent = text
}
const fmt = (n) => Number.isFinite(n) ? n.toLocaleString('zh-CN') : '—'
const pad = (n) => String(n).padStart(2, '0')
const localTime = (timestamp, zone = 'Asia/Singapore') => {
  if (!timestamp) return '—'
  const parts = new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone,
  }).formatToParts(timestamp * 1000)
  const d = Object.fromEntries(parts.map(p => [p.type, p.value]))
  return d.month + '/' + d.day + ' ' + d.hour + ':' + d.minute
}
const days = '日一二三四五六'

export function tokenCounts(row) {
  if (!row) return {}
  const cache = row.read + row.write
  return { total: row.input + cache + row.output, cache, ...row }
}

export function readSchedule(raw, zone = 'Asia/Singapore') {
  const cron = /^(\d{1,2}) (\d{1,2}) \* \* (\*|1-5|[0-6])$/.exec(raw)
  if (cron) {
    const time = pad(cron[2]) + ':' + pad(cron[1])
    const type = cron[3] === '*' ? 'daily' : cron[3] === '1-5' ? 'work' : 'week'
    const label = type === 'daily' ? '每天' : type === 'work' ? '周一至周五' : '每周' + days[cron[3]]
    return { type, time, day: cron[3], label: label + ' ' + time }
  }
  const minutes = /^every (\d+)m$/.exec(raw)?.[1]
  if (minutes) return { type: 'interval', minutes, label: '每 ' + minutes + ' 分钟' }
  if (/^\d{4}-\d\d-\d\dT/.test(raw) && Number.isFinite(Date.parse(raw))) {
    const when = new Date(raw).toLocaleString('sv-SE', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
    })
    return { type: 'once', date: when.slice(0, 10), time: when.slice(-5), label: when }
  }
  return { type: 'cron', expr: raw, label: raw }
}

export function makeSchedule(data) {
  if (data.type === 'cron') return data.expr.trim()
  if (data.type === 'once') return data.date + 'T' + data.time + ':00'
  if (data.type === 'interval') return 'every ' + data.minutes + 'm'
  const [h, m] = data.time.split(':').map(Number)
  return m + ' ' + h + ' * * ' + ({ daily: '*', work: '1-5', week: data.day })[data.type]
}

async function request(panel, operation, task, values) {
  if (!canManage(panel.hass)) throw Error('需要管理员权限。')
  const req = { operation }
  if (task) Object.assign(req, { job: task.id, revision: task.revision })
  if (values) req.values = values
  const reply = await panel.hass.callWS({ type: 'feng_containers/hermes', request: req })
  if (!reply || reply.error) throw Error(errors[reply?.error] || '无法确认结果，请刷新核对。')
  return reply
}

export function hermesPanel(panel) {
  if (!panel.config.hermes || !canManage(panel.hass)) return ''
  return `<section class="panel hm-panel" aria-label="Hermes">
    <div class="hm-head">
      <h2>${icon('robot-outline')}Hermes<span class="hm-state">连接中</span></h2>
      <div class="periods" role="group" aria-label="用量周期">${Object.entries(periods)
        .map(([key, name]) => '<button data-span="' + key + '" aria-pressed="false">' + name + '</button>').join('')}</div>
      <div class="hm-shortcuts">
        <button class="hm-tasks" disabled>${icon('calendar-clock')}定时任务</button>
        <button class="hm-add" aria-label="新建任务" title="新建任务" disabled>${icon('plus')}</button>
      </div>
    </div>
    <div class="hm-grid">
      <div><span>密钥花费</span><strong data-cost>—</strong></div>
      <div><span>总 Token</span><strong data-value="total">—</strong></div>
      <div><span>调用次数</span><strong data-value="calls">—</strong></div>
    </div>
    <details class="hm-info"><summary>用量与运行详情${icon('chevron-down')}</summary>
      <div class="row"><div class="hm-health"><b></b><span></span><span></span><span></span></div>
        <button class="hm-refresh" aria-label="刷新 Hermes">${icon('refresh')}</button></div>
      <button class="hm-next" disabled><span></span>${icon('chevron-right')}</button>
      <div class="hm-breakdown"></div>
      <p class="hm-note"></p><p>Token 与调用次数仅统计 Hermes，按会话开始日归类，包含辅助调用。</p>
    </details>
  </section>`
}

export function dollars(value) {
  if (value == null || !/^\d+(\.\d+)?$/.test(value)) return '—'
  return '$' + Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 })
}

function paintUsage(root) {
  const row = root.data?.usage?.[root.period]
  const totals = tokenCounts(row)
  const billing = root.data?.billing
  const cost = dollars(billing?.amounts?.[root.period])
  write(root, '[data-cost]', cost)
  write(root, '.hm-note', cost === '—' ? '此周期暂无完整扣费记录。' :
    'New API 密钥实扣（美元），含测试及共用密钥的其他请求。更新于 ' + localTime(billing.clock))
  root.querySelectorAll('[data-span]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.span === root.period)))
  root.querySelectorAll('[data-value]').forEach((b) => b.textContent = fmt(totals[b.dataset.value]))
  const list = el(root, '.hm-breakdown')
  list.textContent = row ? (row.models.length ? '' : '此周期没有调用记录') : '暂无用量数据'
  for (const model of row?.models || []) {
    const entry = document.createElement('div')
    entry.innerHTML = '<b></b><strong></strong><small></small>'
    write(entry, 'b', model.model)
    write(entry, 'strong', fmt(tokenCounts(model).total) + ' Token')
    write(entry, 'small', '调用 ' + fmt(model.calls) + ' 次 · 输入 ' + fmt(model.input) +
      ' · 缓存读 ' + fmt(model.read) + ' / 写 ' + fmt(model.write) + ' · 输出 ' + fmt(model.output))
    list.append(entry)
  }
}

export async function refreshHermes(panel) {
  const root = el(panel.root, '.hm-panel')
  if (!root || !panel.isConnected || document.hidden) return
  if (!canManage(panel.hass)) return root.remove()
  if (!root.period) {
    root.period = 'all'
    el(root, '.hm-refresh').onclick = () => refreshHermes(panel)
    for (const button of root.querySelectorAll('[data-span]')) button.onclick = () => {
      root.period = button.dataset.span
      paintUsage(root)
    }
    for (const button of root.querySelectorAll('.hm-tasks,.hm-next,.hm-add'))
      button.onclick = () => openTasks(panel, button, button.matches('.hm-add'))
  }
  if (root.pending) {
    root.reload = true
    return
  }
  root.pending = true
  const refresh = el(root, '.hm-refresh')
  refresh.disabled = true
  try {
    root.data = await request(panel, 'summary')
  } catch {
    root.data = null
  } finally {
    root.pending = false
    refresh.disabled = false
  }
  if (!root.isConnected) return
  if (!canManage(panel.hass)) return root.remove()
  const s = root.data
  const ready = s?.status === 'running'
  const state = !s ? '读取失败' : !ready ? (s.status === 'offline' ? '离线' : '未就绪')
    : s.weixin !== 'connected' ? '微信断开' : s.scheduler === false ? '调度延迟' : s.agents ? '处理中' : '运行中'
  write(root, '.hm-state', state)
  el(root, '.hm-state').classList.toggle('problem', !ready || s.weixin !== 'connected' || s.scheduler === false)
  const readings = [s?.model || '—', ready ? (s.weixin === 'connected' ? '微信已连接' : '微信未连接') : '',
    ready ? (s.scheduler == null ? '调度状态未知' : s.scheduler ? '调度正常' : '调度延迟') : '',
    ready ? memorySize(s.memory) + ' · 已运行 ' + uptime(s.uptime) : '']
  el(root, '.hm-health').childNodes.forEach((item, i) => {
    item.textContent = readings[i]
    item.classList.toggle('problem', (i === 1 && s?.weixin !== 'connected') || (i === 2 && !s?.scheduler))
  })
  write(root, '.hm-next span', !ready ? '暂时无法管理任务，请刷新' : s.next ? '下次执行 · ' + localTime(s.next)
    : s.count ? '暂无待执行任务' : '还没有定时任务')
  for (const btn of root.querySelectorAll('.hm-tasks,.hm-add,.hm-next')) btn.disabled = !ready
  paintUsage(root)
  if (root.reload) {
    root.reload = false
    refreshHermes(panel)
  }
}

function jobForm(job) {
  const form = document.createElement('form')
  form.className = 'hm-form'
  const spec = readSchedule(job?.schedule || '0 8 * * *', job?.timezone)
  form.innerHTML = `<label>任务名称<input required maxlength="200" name="name" placeholder="例如 早间简报"></label>
    <label>要 Hermes 做什么<textarea required maxlength="5000" rows="3" name="prompt"
      placeholder="汇总昨晚的网络用量和离线设备"></textarea></label>
    <fieldset><legend>执行频率</legend><div class="hm-choices">${Object.entries({
      daily: '每天', work: '周一至五', week: '每周', once: '单次', interval: '间隔', cron: 'Cron',
    }).map(([key,label]) => '<button type="button" data-type="' + key + '">' + label + '</button>').join('')}</div></fieldset>
    <div class="hm-when">
      <label data-show="once">日期<input name="date" type="date" required></label>
      <fieldset data-show="week"><legend>星期</legend><div class="hm-choices hm-week">${[1,2,3,4,5,6,0]
        .map(i => '<button type="button" aria-label="周' + days[i] + '" data-day="' + i + '">' + days[i] + '</button>').join('')}</div></fieldset>
      <label data-show="daily work week once">时间<input type="time" required name="time"></label>
      <label data-show="interval">间隔分钟<input type="number" name="minutes" min="1" max="525600" required></label>
      <label data-show="cron">Cron 表达式<input name="expr" required maxlength="160" placeholder="0 8 * * 1-5"></label>
    </div>
    <small class="hm-zone"></small>
    <fieldset><legend>结果发送到</legend><div class="hm-choices">${Object.entries(delivery)
      .filter(([key]) => key !== 'original' || job?.deliver === 'original')
      .map(([key,label]) => '<button type="button" data-target="' + key + '">' + label + '</button>').join('')}</div></fieldset>
    <small class="hm-explain"></small>
    <div class="hm-save"><button type="button" class="hm-cancel">取消</button>
      <button class="hm-primary" type="submit">${job ? '保存修改' : '创建任务'}</button></div>`
  const fields = form.elements
  for (const name of ['name','prompt']) fields.namedItem(name).value = job?.[name] || ''
  fields.namedItem('time').value = spec.time || '08:00'
  fields.namedItem('date').value = spec.date || ''
  fields.namedItem('minutes').value = spec.minutes || '60'
  fields.namedItem('expr').value = spec.expr || ''
  write(form, '.hm-zone', '时区 · ' + (job?.timezone || 'Asia/Singapore'))
  const selection = { type: spec.type, day: spec.type === 'week' ? spec.day : '1', target: job?.deliver || 'weixin' }
  function update() {
    for (const node of form.querySelectorAll('[data-show]')) {
      node.hidden = !node.dataset.show.split(' ').includes(selection.type)
      for (const field of node.querySelectorAll('input,button')) field.disabled = node.hidden
    }
    for (const [k, value] of Object.entries(selection))
      for (const btn of form.querySelectorAll('[data-' + k + ']'))
        btn.setAttribute('aria-pressed', String(value === btn.dataset[k]))
    write(form, '.hm-explain', selection.target === 'weixin' ? '微信推送受会话窗口限制。' :
      selection.target === 'local' ? '仅在 Hermes 留存结果，不发消息。' : '沿用任务原来的接收渠道。')
  }
  for (const btn of form.querySelectorAll('.hm-choices button')) btn.onclick = () => {
    Object.assign(selection, btn.dataset)
    update()
  }
  update()
  form.values = () => {
    const data = Object.fromEntries(new FormData(form))
    const schedule = makeSchedule({ ...data, ...selection })
    const unchanged = job && schedule === makeSchedule(spec)
    return { name: data.name.trim(), prompt: data.prompt.trim(), deliver: selection.target,
      schedule: unchanged ? job.schedule : schedule }
  }
  return form
}

function taskRow(task) {
  const row = document.createElement('article')
  const state = task.state === 'paused' ? '已暂停' : task.state === 'running' ? '执行中' :
    task.enabled ? '已启用' : task.state === 'completed' ? '已完成' : '已停用'
  const result = { ok: '成功', success: '成功', error: '失败', failed: '失败', delivery_error: '发送失败' }
  row.innerHTML = `<div class="row"><b></b><small></small></div><p></p><small></small>
    <div class="hm-actions"></div>`
  write(row, 'b', task.name)
  write(row, '.row small', state)
  write(row, 'p', readSchedule(task.schedule, task.timezone).label + ' · ' + delivery[task.deliver])
  write(row, 'article > small', [
    task.next && '下次 ' + localTime(task.next, task.timezone),
    task.last && '上次 ' + localTime(task.last, task.timezone) + ' ' + (result[task.result] || ''),
    task.timezone && task.timezone !== 'Asia/Singapore' && task.timezone,
  ].filter(Boolean).join(' · ') || '暂无执行记录')
  for (const [op, label] of Object.entries(actions)) {
    if (!task.actions.includes(op)) continue
    const btn = document.createElement('button')
    btn.dataset.action = op
    btn.textContent = label
    btn.setAttribute('aria-label', label + '任务「' + task.name + '」')
    el(row, '.hm-actions').append(btn)
  }
  row.task = task
  return row
}

function openTasks(panel, trigger, create) {
  if (!canManage(panel.hass) || el(panel.root, '.hm-dialog[open]')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'ct-dialog hm-dialog'
  dialog.setAttribute('aria-labelledby', 'hm-title')
  dialog.innerHTML = `<div class="ct-top"><h2 id="hm-title"></h2>
    <button class="ct-refresh" aria-label="刷新任务">${icon('refresh')}</button>
    <button class="dismiss" aria-label="关闭任务管理">${icon('close')}</button></div>
    <div class="hm-feedback" role="status"></div>
    <div class="hm-body"></div>
    <div class="ct-foot"><small>Hermes 调度器</small><button class="hm-primary">${icon('plus')}新建任务</button></div>`
  const content = el(dialog, '.hm-body'), footer = el(dialog, '.ct-foot')
  const refresh = el(dialog, '.ct-refresh'), message = el(dialog, '.hm-feedback')
  let working = false, invalid = true
  function feedback(text, failed = false) {
    message.textContent = text
    message.classList.toggle('problem', failed)
  }
  function lock(value) {
    working = value
    dialog.setAttribute('aria-busy', String(value))
    for (const b of dialog.querySelectorAll('[data-action],.hm-primary,.hm-cancel,.ct-refresh'))
      b.disabled = value || (!!b.dataset.action && invalid)
    const form = el(dialog, 'form')
    if (form) form.inert = value
  }
  function editor(job) {
    write(dialog, 'h2', job ? '编辑任务' : '新建任务')
    refresh.hidden = footer.hidden = true
    const form = jobForm(job)
    content.replaceChildren(form)
    content.scrollTop = 0
    feedback('')
    el(form, '.hm-cancel').onclick = () => create ? dialog.close() : load()
    form.onsubmit = (event) => {
      event.preventDefault()
      const values = form.values()
      if (!values.name || !values.schedule || !values.prompt) return feedback('请完整填写任务。', true)
      operate(job ? 'update' : 'create', job, values)
    }
  }
  async function load(note = '') {
    if (working || !dialog.open) return
    write(dialog, 'h2', '定时任务')
    footer.hidden = refresh.hidden = false
    invalid = true
    lock(true)
    feedback('正在读取任务…')
    try {
      const { items } = await request(panel, 'tasks')
      if (!dialog.open) return
      write(footer, 'small', '已启用 ' + items.filter(t => t.enabled).length + ' / ' + items.length)
      const sorted = items.sort((a,b) => (a.next || Infinity) - (b.next || Infinity))
      content.replaceChildren(...sorted.map(taskRow))
      if (!items.length) content.textContent = '暂无任务，可新建提醒或定期查询。'
      invalid = false
      feedback(note)
    } catch {
      content.replaceChildren()
      feedback('任务读取失败，请刷新重试。', true)
    } finally {
      lock(false)
    }
  }
  async function operate(op, task, values, btn) {
    if (working || !dialog.open || (btn && invalid)) return
    lock(true)
    try {
      if (op === 'delete' || op === 'run') {
        const detail = op === 'delete' ? '将移除这条计划，无法撤销。' :
          '将提交一次实际执行，可能消耗模型额度、操作设备或发送通知。'
        if (!await confirmDevice(btn, actions[op] + '「' + task.name + '」？', detail, '确认' + actions[op])) return
      }
      if (!dialog.open || !dialog.isConnected || document.hidden) return
      if (op === 'update' && !values) {
        const { item } = await request(panel, 'detail', task)
        if (dialog.open) editor(item)
        return
      }
      feedback('正在提交…')
      const result = await request(panel, op, task, values)
      if (!result.ok) throw Error('请刷新确认结果。')
      refreshHermes(panel)
      if (!dialog.open) return
      const note = { create: '任务已创建', update: '任务已更新', run: '已提交运行，请稍后刷新查看结果',
        resume: '任务已恢复', pause: '任务已暂停', delete: '任务已删除' }
      lock(false)
      await load(note[op])
    } catch (e) {
      feedback(Object.values(errors).includes(e?.message) ? e.message : '结果未确认，请刷新核对。', true)
    } finally {
      lock(false)
    }
  }
  dialog.onclick = (event) => {
    const btn = event.target.closest('button')
    if (event.target === dialog || btn?.matches('.dismiss')) dialog.close()
    else if (btn === refresh) load()
    else if (btn && footer.contains(btn)) editor()
    else if (btn?.dataset.action) operate(btn.dataset.action, btn.closest('article').task, null, btn)
  }
  dialog.onclose = () => {
    dialog.remove()
    trigger.focus({ preventScroll: true })
  }
  panel.root.querySelector('main').append(dialog)
  if (create) editor()
  dialog.showModal()
  if (!create) load()
}
