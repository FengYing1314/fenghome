import { confirmDevice } from './picker.js'

const operations = { start: '启动', stop: '停止', restart: '重启' }
const states = {
  running: '运行中', created: '待启动', exited: '已停止', paused: '已暂停',
  restarting: '重启中', removing: '移除中', dead: '异常',
}
const errors = {
  players: '还有玩家在线，未中断游戏。',
  unverified: '无法确认在线人数，请等游戏服就绪后再试。',
  changed: '容器状态已改变，请核对最新状态后再操作。',
  denied: '当前容器不允许此操作。',
  busy: '另一个操作还在执行，请稍后刷新。',
  uncertain: '状态尚未确认，请稍后刷新。',
}

export function canManage(hass) {
  return !!(hass?.user?.is_admin && hass.config?.components?.includes('feng_containers'))
}

export function allowed(item) {
  if (!item || item.kind === 'home' || !Array.isArray(item.actions)) return []
  const actions = item.state === 'running' ? ['restart', 'stop']
    : ['created', 'exited'].includes(item.state) ? ['start'] : []
  return actions.filter((key) => item.actions.includes(key))
}

export function memorySize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  const mib = bytes / 1048576
  return mib >= 1024 ? (mib / 1024).toFixed(2) + ' GiB' : Math.round(mib) + ' MiB'
}

export function uptime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '—'
  const hours = Math.floor(seconds / 3600), mins = Math.floor(seconds / 60) % 60
  if (hours >= 24) return Math.floor(hours / 24) + ' 天 ' + hours % 24 + ' 小时'
  if (hours) return hours + ' 时 ' + mins + ' 分'
  return mins ? mins + ' 分钟' : '不足 1 分钟'
}

function warning(item, op) {
  if (op === 'start') return '启动后将恢复此服务并占用主机资源。'
  const effect = item.kind === 'game' ? '游戏连接会中断。检测到玩家在线时将取消操作。'
    : item.kind === 'camera' ? '实时画面和依赖此视频流的功能会中断。'
      : '此容器提供的服务会中断。'
  return effect + (op === 'stop' ? '需要手动再次启动。' : '请等待服务重新就绪。')
}

const icon = (key) => '<ha-icon aria-hidden="true" icon="mdi:' + key + '"></ha-icon>'
const glyphs = { hermes: 'robot-outline', home: 'home-assistant', game: 'cube-outline', camera: 'cctv' }
const find = (el, selector) => el.querySelector(selector)

function row() {
  const el = document.createElement('article')
  el.innerHTML = `<div class="ct-head"><i></i><b></b><span class="ct-state"></span></div>
    <div class="ct-readings">
      <div><small>CPU</small><strong></strong></div>
      <div><small>内存</small><strong></strong></div>
      <div><small>运行时长</small><strong></strong></div>
    </div>
    <div class="ct-bottom">
      <button class="ct-more" aria-expanded="false">详情${icon('chevron-down')}</button>
      <span class="ct-lock">${icon('lock-outline')}只读</span>
      <button data-op="start">${icon('play-outline')}启动</button>
      <button data-op="restart">${icon('restart')}重启</button>
      <button data-op="stop">${icon('stop-circle-outline')}停止</button>
    </div>
    <dl hidden><dt>容器名</dt><dd></dd><dt>镜像</dt><dd></dd><dt>CPU 配额</dt><dd></dd>
      <dt>内存限制</dt><dd></dd><dt>自动重启</dt><dd></dd></dl>`
  find(el, '.ct-more').onclick = (e) => {
    const detail = find(el, 'dl')
    detail.hidden = !detail.hidden
    e.currentTarget.setAttribute('aria-expanded', String(!detail.hidden))
  }
  return el
}

function paint(el, item, busy) {
  el.item = item
  const state = item.health === 'unhealthy' ? '健康异常'
    : item.health === 'starting' && item.state === 'running' ? '启动中'
      : Object.hasOwn(states, item.state) ? states[item.state] : '未知'
  el.classList.toggle('ct-ok', state === '运行中')
  const glyph = Object.hasOwn(glyphs, item.kind) ? glyphs[item.kind] : 'docker'
  if (el.dataset.glyph !== glyph) {
    find(el, 'i').innerHTML = icon(glyph)
    el.dataset.glyph = glyph
  }
  find(el, 'b').textContent = item.title
  find(el, '.ct-state').textContent = state
  const values = [Number.isFinite(item.cpu) ? item.cpu.toFixed(1) + '%' : '—',
    memorySize(item.memory), uptime(item.uptime)]
  el.querySelectorAll('strong').forEach((cell, i) => cell.textContent = values[i])
  const details = [item.name, item.image, item.cores ? item.cores + ' 核' : '未限制',
    item.memory_limit ? memorySize(item.memory_limit) : '未限制', item.restarts + ' 次']
  el.querySelectorAll('dd').forEach((cell, i) => cell.textContent = details[i])
  const actions = allowed(item)
  find(el, '.ct-lock').hidden = actions.length > 0
  for (const btn of el.querySelectorAll('[data-op]')) {
    btn.hidden = !actions.includes(btn.dataset.op)
    btn.disabled = busy
    btn.setAttribute('aria-label', operations[btn.dataset.op] + item.title)
  }
}

export function openContainers(panel, trigger, entity) {
  if (!canManage(panel.hass) || panel.root.querySelector('.ct-dialog[open]')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'ct-dialog'
  dialog.setAttribute('aria-label', '容器管理')
  dialog.innerHTML = `<div class="ct-top"><h2>${icon('docker')}容器管理</h2>
    <button class="ct-refresh" aria-label="刷新容器">${icon('refresh')}</button>
    <button class="dismiss" autofocus aria-label="关闭容器管理">${icon('close')}</button></div>
    <div class="ct-summary"><b>正在读取容器…</b><small></small></div>
    <div class="ct-feedback" role="status"></div>
    <div class="ct-list"></div>
    <div class="ct-foot"><small>CPU 以单核为 100%</small>
      <button class="link">${icon('history')}数量历史</button></div>`
  const list = find(dialog, '.ct-list'), refresh = find(dialog, '.ct-refresh')
  const message = find(dialog, '.ct-feedback')
  let timer, loading = false, busy = false, valid = false, pending
  function feedback(value, failed = false) {
    message.textContent = value
    message.classList.toggle('failed', failed)
  }
  function lock() {
    refresh.disabled = busy || loading
    for (const btn of list.querySelectorAll('[data-op]')) btn.disabled = busy || !valid
  }
  function update(items) {
    const rows = new Map([...list.children].map((el) => [el.item.name, el]))
    items.forEach((item, i) => {
      const el = rows.get(item.name) || row()
      if (list.children[i] !== el) list.insertBefore(el, list.children[i] || null)
      paint(el, item, busy)
      rows.delete(item.name)
    })
    rows.forEach((el) => el.remove())
    const count = items.filter((i) => i.state === 'running').length
    // 只更新当前入口，历史数据继续以宿主机的定时采样为准。
    const value = find(trigger, '.value')
    if (value && find(trigger, '.unit')?.textContent === '个') value.textContent = String(count)
    find(dialog, '.ct-summary b').textContent = items.length ? count + ' / ' + items.length + ' 运行中' : '暂无容器'
    find(dialog, '.ct-summary small').textContent =
      new Date().toLocaleTimeString('zh-CN', { hour12: false }) + ' 更新'
  }
  function poll() {
    clearTimeout(timer)
    if (!busy && dialog.open && !document.hidden) timer = setTimeout(load, 10000)
  }
  async function load() {
    if (loading || busy || !dialog.open || document.hidden) return
    if (!canManage(panel.hass)) return dialog.close()
    loading = true
    clearTimeout(timer)
    lock()
    try {
      pending = panel.hass.callWS({ type: 'feng_containers/list' })
      const reply = await pending
      if (!dialog.open || !dialog.isConnected) return
      if (!Array.isArray(reply?.items)) throw Error()
      update(reply.items)
      if (!valid) feedback('')
      valid = true
    } catch {
      valid = false
      feedback('读取失败，操作已暂停。请刷新后重试。', true)
      find(dialog, '.ct-summary b').textContent = '数据不可用'
    } finally {
      loading = false
      lock()
      poll()
    }
  }
  async function operate(btn) {
    const card = btn.closest('article'), item = card.item, op = btn.dataset.op
    if (!valid || busy || !allowed(item).includes(op)) return
    const name = operations[op]
    clearTimeout(timer)
    busy = true
    refresh.disabled = true
    try {
      const yes = await confirmDevice(btn, name + item.title + '？', warning(item, op), '确认' + name)
      if (loading) await pending
      if (!yes || !valid || !dialog.open || !canManage(panel.hass) || document.hidden) return
      if (card.item.revision !== item.revision || !allowed(card.item).includes(op))
        return feedback(errors.changed, true)
      lock()
      feedback('正在' + name + item.title + '…')
      const reply = await panel.hass.callWS({ type: 'feng_containers/control', operation: op,
        name: item.name, revision: item.revision })
      if (reply?.ok) feedback(item.title + '已' + name + (op === 'stop' ? '。' : '，服务就绪可能需要一些时间。'))
      else feedback(errors[reply?.error] || '无法确认结果，请刷新后核对。', true)
    } catch {
      feedback('连接中断，操作结果未知，请刷新核对。', true)
    } finally {
      busy = false
      lock()
      await load()
    }
  }
  const visibility = () => {
    if (document.hidden) {
      clearTimeout(timer)
      valid = false
      lock()
    } else load()
  }
  refresh.onclick = load
  find(dialog, '.dismiss').onclick = () => dialog.close()
  find(dialog, '.ct-foot button').onclick = () => {
    dialog.close()
    panel.fire('hass-more-info', { entityId: entity })
  }
  list.onclick = (e) => {
    const btn = e.target.closest('[data-op]')
    if (btn) operate(btn)
  }
  dialog.addEventListener('close', () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', visibility)
    trigger.setAttribute('aria-expanded', 'false')
    dialog.remove()
  }, { once: true })
  trigger.setAttribute('aria-expanded', 'true')
  find(panel.root, 'main').append(dialog)
  dialog.showModal()
  document.addEventListener('visibilitychange', visibility)
  load()
}
