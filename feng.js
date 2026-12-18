import { changeCodex, refreshCodex, slideCodex, syncAutoResume } from './codex.js'
import { hermesPanel, refreshHermes } from './hermes.js'
import { canManage, openContainers } from './containers.js'
import { lastRun, ruleFilters, ruleIndex, ruleState, ruleStatus } from './automations.js'
import { applyDevices, labeledDevices } from './devices.js'
import { palettes } from './tokens.js'
import { openPicker, confirmDevice } from './picker.js'
import { scene, landscape, displayArt } from './art.js'
import {
  amount,
  duration,
  flowHistory,
  flowReading,
  freshSample,
  speed,
  clamp,
  display,
  gameMetric,
  gameStatus,
  keyOf,
  metric,
  number,
  trend,
  unavailable,
} from './metrics.js'
import { command, displayState, litLamps, optionLabel, optionsFor, stepTarget, valueFor } from './controls.js'
import { style } from './style.js'

const esc = (text) =>
  String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const icon = (name) =>
  `<ha-icon aria-hidden="true" icon="mdi:${esc(name?.replace(/^mdi:/, '') || 'information-outline')}"></ha-icon>`
const themes = {
  auto: ['自动', 'theme-light-dark'],
  light: ['浅色', 'white-balance-sunny'],
  dark: ['深色', 'weather-night'],
}

const pages = {
  overview: ['总览', 'home-variant-outline'],
  rooms: ['房间', 'floor-plan'],
  lights: ['灯光', 'lightbulb-group-outline'],
  camera: ['厨房', 'cctv'],
  environment: ['环境', 'chart-line'],
  batteries: ['电池', 'battery-medium'],
  ops: ['运维', 'server-network'],
  codex: ['Codex', 'console'],
  automations: ['自动化', 'robot-outline'],
}
const action = (type, id, html, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-do="${type}" data-key="${esc(id)}" ${attrs}>${html}</button>`
const go = (to, label, cls = '', attrs = '') => action('go', to, label, cls, attrs)
const info = (id, label, cls = '', attrs = '') => action('info', id, label, cls, attrs)
const heading = (name, extra = '') => `<div class="heading"><h2>${esc(name)}</h2>${extra}</div>`
const title = (name, glyph, extra = '') =>
  `<div class="row title"><h2>${icon(glyph)}${esc(name)}</h2>${extra}</div>`
const box = (head, body, cls = '') => `<section class="panel ${cls}">${head}${body}</section>`
const initialized = () => document.visibilityState !== 'hidden'

// 元素只在换页或修改配置时重建。HA 推送、时钟和历史数据更新都保留原生子卡片。
class FengPanel extends HTMLElement {
  constructor() {
    super()
    this.root = this.attachShadow({ mode: 'open' })
    this.root.addEventListener('input', (event) => slideCodex(this, event.target))
    this.root.addEventListener('click', (event) => this.handleClick(event))
    this.onRoomRoute = () => {
      cancelAnimationFrame(this.roomFrame)
      this.roomFrame = requestAnimationFrame(() => this.locateRoom())
    }
    this.refresh = () => {
      if (initialized()) {
        this.readAppearance()
        this.sync(true)
        refreshHermes(this)
        refreshCodex(this)
      }
    }
    this.busy = new Set()
    this.adjusting = new Map()
    this.sentTemperatures = new Map()
  }
  setConfig(config) {
    if (!Object.hasOwn(pages, config.path)) throw Error('未知面板')
    this.base = config
    if (this.hass) this.prepare()
  }
  prepare() {
    const base = this.base,
      connection = this.hass.connection
    const apply = (extra, warning) => {
      if (this.base !== base || this.hass.connection !== connection) return
      const entries = [...(Array.isArray(base.catalog) ? base.catalog : []), ...extra]
      const { page, issues } = applyDevices(base, entries, this.hass.states)
      if (warning) issues.push(warning)
      this.issues = issues
      this.showPage(page)
    }
    if (!base.deviceLabels || !this.hass.connection) return apply([])
    this.root.innerHTML =
      '<style>' + style + '</style><main><div class="wrap" role="status">正在读取设备…</div></main>'
    this.effects = null
    labeledDevices(this.hass, base.deviceLabels).then(
      (list) => apply(list),
      () => apply([], '无法读取设备标签，已显示原有配置'),
    )
  }
  showPage(config) {
    this.config = config
    this.lamps = new Set(config.lampIds || [])
    this.meters = config.powerMeters || {}
    this.metricPrefix = config.metricPrefix || 'sensor.host_'
    if (this.hass) this.render()
  }
  set hass(value) {
    const first = !this._hass || this._hass.connection !== value.connection
    this._hass = value
    if (!this.base) return
    if (first) this.prepare()
    else if (initialized()) this.sync(false)
  }
  get hass() {
    return this._hass
  }
  getCardSize() {
    return 14
  }
  connectedCallback() {
    document.addEventListener('visibilitychange', this.refresh)
    window.addEventListener('storage', this.refresh)
    window.addEventListener('popstate', this.onRoomRoute)
    window.addEventListener('location-changed', this.onRoomRoute)
    if (this.config?.path === 'rooms') this.onRoomRoute()
    this.clock = setInterval(this.refresh, this.base?.path === 'codex' ? 12000 : 30000)
    if (this.config && this.hass) {
      this.refresh()
      this.restorePosition()
    }
  }
  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this.refresh)
    window.removeEventListener('storage', this.refresh)
    window.removeEventListener('popstate', this.onRoomRoute)
    window.removeEventListener('location-changed', this.onRoomRoute)
    cancelAnimationFrame(this.roomFrame)
    cancelAnimationFrame(this.restoreFrame)
    this.root.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close())
    clearInterval(this.clock)
    clearTimeout(this.hideMessage)
    this.clearAdjustments()
  }
  fire(name, detail) {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }))
  }
  notice(message) {
    const target =
      this.root.querySelector('dialog[open] .notice') || this.root.querySelector('main > .notice')
    if (!target) return
    target.textContent = message
    clearTimeout(this.hideMessage)
    this.hideMessage = setTimeout(() => (target.textContent = ''), 3600)
  }
  async handleClick(event) {
    const codex = event.composedPath().find((x) => x.dataset?.cx && x.getRootNode() === this.root)
    if (codex) return changeCodex(this, codex)
    const btn = event.composedPath().find((x) => x.dataset?.do && x.getRootNode() === this.root)
    if (!btn) {
      if (event.target instanceof HTMLDialogElement) event.target.close()
      return
    }
    const { do: op, key } = btn.dataset
    if (op === 'period' && ['day', 'week', 'month'].includes(key)) {
      this.period = key
      return this.sync(true)
    }
    if (op === 'room-filter') return this.selectRoom(key)
    if (op === 'lights-off') return this.lightsOff(btn)
    if (op === 'go' && key === this.config.path && btn.closest('nav')) {
      if (key === 'rooms') this.selectRoom('')
      this.root.querySelector('.wrap').scrollTo({ top: 0 })
      history.replaceState({ ...history.state, fengScroll: null }, '')
      return
    }
    if (op === 'warmer' || op === 'cooler') return this.adjust(btn)
    if (op === 'containers') return openContainers(this, btn, key)
    if (op === 'copy-game' && key === this.config.minecraft?.address) {
      try {
        await navigator.clipboard.writeText(key)
        this.notice('已复制服务器地址')
      } catch {
        this.notice('请手动复制 ' + key)
      }
      return
    }
    if (op === 'rule-filter' || op === 'rule-reset') {
      this.ruleFilter = key || 'all'
      if (op === 'rule-reset') {
        const input = this.root.querySelector('.rule-search input')
        input.value = this.ruleQuery = ''
        input.focus()
      }
      return this.filterRules()
    }
    if (op === 'rule-top') return this.root.querySelector('.wrap').scrollTo({ top: 0 })
    if (op === 'blank' || op === 'wake') {
      const screen = this.config.display
      if (screen?.sensor !== key) return
      const id = op === 'wake' ? screen.wake_button : screen.button
      if (op === 'wake' && id === screen.button) return
      await this.operate(btn, this.hass.states[id])
      return
    }
    if (op === 'choice') {
      const original = this.hass.states[key]
      const field = btn.dataset.field
      return openPicker(btn, original, (value) => {
        const current = this.hass.states[key]
        if (!current || current.state !== original.state ||
            valueFor(current, field) !== valueFor(original, field) ||
            !command(current, field, value)) return this.notice('设备状态已变化，请重新选择')
        return this.operate(btn, value)
      })
    }
    if (op === 'fridge') return this.root.querySelector('.fridge-dialog').showModal()
    if (op === 'close' || op === 'info' || op === 'go') btn.closest('dialog')?.close()
    if (op === 'go') {
      // 仅记录当前历史项。主动切换底栏创建的新页面从顶部开始。
      const wrap = this.root.querySelector('.wrap')
      if (wrap.scrollHeight > wrap.clientHeight) {
        const position = { path: this.config.path, top: wrap.scrollTop, link: key }
        history.replaceState({ ...history.state, fengScroll: position }, '')
      }
      if (
        this.config.preview &&
        this.dispatchEvent(new CustomEvent('preview-go', { detail: key, cancelable: true })) ===
          false
      )
        return
      const url = key.startsWith('/') ? key : (this.config.dashboard || '/home-rooms') + '/' + key
      if (url === location.pathname + location.search) return
      history.pushState(null, '', url)
      window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }))
    } else if (op === 'voice') {
      this.notice(key)
    } else if (op === 'info') {
      this.fire('hass-more-info', { entityId: key })
    } else if (op === 'details') {
      const card = btn.closest('.machine')
      const expanded = card.classList.toggle('expanded')
      btn.setAttribute('aria-expanded', String(expanded))
      btn.querySelector('span').textContent = expanded ? '收起' : '详情'
    } else if (op === 'theme') {
      this.root.querySelector('.appearance').showModal()
    } else if (op === 'mode' || op === 'palette') {
      if (op === 'mode') this.theme = key
      else this.palette = key
      try {
        localStorage.setItem('feng-home-' + op, key)
      } catch {}
      this.sync(true)
    } else if (op === 'power') {
      await this.operate(btn)
    }
  }
  powerReading(id) {
    const meter = this.meters?.[id]
    if (!meter || unavailable(this.raw(meter))) return ''
    return this.fmt(meter)
  }
  clearAdjustments() {
    for (const { timer } of this.adjusting.values()) clearTimeout(timer)
    this.adjusting.clear()
  }
  adjust(btn) {
    const { key, do: op } = btn.dataset
    const state = this.hass.states[key]
    const draft = this.adjusting.get(key)
    if (btn.disabled || this.busy.has(key)) return
    const next = stepTarget(state, op === 'warmer' ? 1 : -1, draft?.target)
    if (next == null) return
    const temperature = valueFor(state, 'temperature')
    clearTimeout(draft?.timer)
    this.adjusting.delete(key)
    if (draft && (draft.mode !== state.state || draft.original !== temperature)) {
      this.notice('温度或模式已变化，请重新调节')
    } else if (next !== temperature) {
      // 快速连点仅预览最终温度，停止连点后再核对模式、原值和设备步进。
      const timer = setTimeout(() => {
        this.adjusting.delete(key)
        const live = this.hass.states[key]
        if (!btn.isConnected || !initialized() || state.state !== live?.state ||
            valueFor(live, 'temperature') !== temperature || !command(live, 'temperature', next)) {
          this.sync(true)
          return this.notice('温度未提交，请核对设备状态')
        }
        this.operate(btn, next, 'temperature')
      }, 360)
      this.adjusting.set(key, { mode: state.state, original: temperature, target: next, timer })
    }
    this.sync(true)
  }
  async operate(btn, value, field) {
    const { key, do: op, guard } = btn.dataset
    const room = btn.closest('[data-room]')?.getAttribute('aria-label')
    const name = btn.dataset.label || '设备'
    const label = room && !name.startsWith(room) ? room + name : name
    if (this.busy.has(key) || this.adjusting.has(key) || (!field && btn.disabled)) return
    const read = () => this.hass.states[key]
    const request = command(read(), field || btn.dataset.field || op, value)
    if (!request) return this.sync(true)
    const { service } = request
    const guardOff = guard && service === 'turn_off'
    const guardChoice = value === 'OFF' || (guard === 'record' && btn.dataset.field === 'option')
    if (guardOff || guardChoice) {
      const watts = this.powerReading(key)
      const prompt = guardOff
        ? '关闭' + label + '？'
        : '将' + label + '改为「' + optionLabel(value) + '」？'
      const detail =
        guard === 'socket'
          ? (watts ? '当前功率 ' + watts + '。' : '') + '连接的设备将断电。'
          : guard === 'camera'
            ? '实时画面和侦测将中断。'
            : guard === 'storage'
              ? '摄像机将停止本地存储。'
              : guard === 'automation'
                ? '停用后不会再自动触发，正在执行的动作也可能中止。'
                : '请确认设备设置。'
      const original = read().state
      const accepted = await confirmDevice(btn, prompt, detail, guardOff ? '确认关闭' : '确认更改')
      if (!accepted) return
      if (read()?.state !== original || !command(read(), btn.dataset.field || op, value)) {
        return this.notice('设备状态已变化，请重新选择')
      }
    }
    return this.sendRequest(key, label, request)
  }
  async sendRequest(key, label, request, grouped = false) {
    const read = () => this.hass.states[key]
    const { domain, service, data, matches } = request
    this.busy.add(key)
    if (service === 'set_temperature') this.sentTemperatures.set(key, data.temperature)
    this.sync(true)
    const until = Date.now() + 6000
    let timer
    try {
      const timeout = new Promise((resolve) => { timer = setTimeout(resolve, 6000) })
      await Promise.race([this.hass.callService(domain, service, data), timeout])
      while (Date.now() < until && read() && !matches(read()))
        await new Promise((resolve) => setTimeout(resolve, 150))
      if (read() && matches(read())) return true
      if (!grouped) this.notice(label + '尚未确认，请检查设备状态')
      return false
    } catch {
      if (!grouped) this.notice(label + '操作失败，请检查设备连接')
      return false
    } finally {
      clearTimeout(timer)
      this.busy.delete(key)
      this.sentTemperatures.delete(key)
      this.sync(true)
    }
  }
  activeLights() {
    const cards = this.config.path === 'overview' ? this.config.lights
      : this.config.groups.flatMap((g) => g.items)
    return litLamps(cards, this.lamps, this.meters, this.hass.states)
  }
  allOffButton() {
    return action('lights-off', '', icon('lightbulb-group-off-outline') + '<span>全关</span>',
      'link lights-off', 'aria-label="关闭亮着的灯" ' + this.bind([...this.lamps], (el) => {
        const active = this.activeLights()
        el.disabled = !active.length || active.some((card) => this.busy.has(card.entity))
      }))
  }
  async lightsOff(btn) {
    const lights = this.activeLights()
    if (!lights.length || btn.disabled) return
    const labels = lights.map((c) => c.name || c.primary || c.entity)
    const yes = await confirmDevice(btn, '关闭这 ' + lights.length + ' 盏灯？', labels.join('、'), '确认关闭')
    if (!yes) return
    const current = this.activeLights()
    if (lights.length !== current.length ||
        lights.some(({ entity }, i) => entity !== current[i].entity || this.busy.has(entity)))
      return this.notice('亮灯情况已变化，请重新确认')
    const requests = lights.map((c) => command(this.hass.states[c.entity], 'power'))
    if (!requests.every((r) => r?.service === 'turn_off')) return
    const results = await Promise.all(
      requests.map((r, i) => this.sendRequest(lights[i].entity, labels[i], r, true)),
    )
    const failed = labels.filter((_, i) => !results[i])
    this.notice(failed.length ? '未确认关闭 · ' + failed.join('、') : '已关闭 ' + lights.length + ' 盏灯')
  }
  power(id, name, guard = '', face = '') {
    const attr = this.bind(id, (el) => {
      const state = this.raw(id)
      const ready =
        !unavailable(state) && (id.startsWith('climate.') || ['on', 'off'].includes(state))
      el.setAttribute('aria-checked', String(ready && state !== 'off'))
      el.setAttribute('aria-busy', String(this.busy.has(id)))
      el.disabled = this.busy.has(id) || this.adjusting.has(id) || !ready
    })
    return action(
      'power',
      id,
      face || '<i></i>',
      face ? 'lamp-switch' : 'toggle',
      `role="switch" aria-label="${esc(name)}开关" data-label="${esc(name)}" data-guard="${esc(guard)}" ${attr}`,
    )
  }
  choice(id, name, field, guard = '') {
    const attr = this.bind(id, (el) => {
      const s = this.hass.states[id],
        options = optionsFor(s, field),
        active = valueFor(s, field)
      const current = field === 'temperature'
        ? (this.adjusting.get(id)?.target ?? this.sentTemperatures.get(id) ?? active ?? '—') + '°C'
        : options.includes(active) ? optionLabel(active) : this.fmt(id)
      el.disabled =
        this.busy.has(id) || this.adjusting.has(id) ||
        unavailable(s?.state) ||
        !options.some((v) => field !== 'mode' || v !== 'off') ||
        (field === 'fan' && s.state === 'off')
      el.querySelector('span').textContent =
        field === 'option' && this.busy.has(id)
          ? '等待确认'
          : field === 'mode' && active === 'off'
            ? '选模式'
            : current
      el.setAttribute('aria-label', name + ' · ' + current)
    })
    return action(
      'choice',
      id,
      '<span></span>' + icon('chevron-down'),
      field === 'temperature' ? 'choice ac-setpoint' : 'choice',
      `aria-haspopup="dialog" aria-expanded="false" data-field="${field}" data-label="${esc(name)}" data-guard="${esc(guard)}" ${attr}`,
    )
  }
  selectRoom(key) {
    const url = new URL(location.href)
    if (key) url.searchParams.set('room', key)
    else url.searchParams.delete('room')
    // 切房间不堆积历史记录，返回键能直接回到进来时的页面。
    history.replaceState({ ...history.state, fengScroll: null }, '', url)
    this.locateRoom()
    const wrap = this.root.querySelector('.wrap')
    wrap.scrollTop = 0
    if (wrap.getBoundingClientRect().top < 0) wrap.scrollIntoView({ block: 'start' })
  }
  locateRoom() {
    const list = this.root.querySelector('.room-list')
    if (!list) return
    const index = new URLSearchParams(location.search).get('room')
    const panels = [...list.querySelectorAll('[data-room]')]
    const active = panels.find((panel) => panel.dataset.room === index)
    list.classList.toggle('one-room', !!active)
    for (const panel of panels) panel.hidden = !!active && panel !== active
    for (const button of this.root.querySelectorAll('[data-do=room-filter]'))
      button.setAttribute('aria-pressed', String(button.dataset.key === (active?.dataset.room || '')))
  }
  raw(id) {
    return this.hass.states[id]?.state
  }
  fmt(id) {
    const s = this.hass.states[id]
    if (s?.state === 'unavailable') return '离线'
    if (unavailable(s?.state)) return '暂无数据'
    try {
      return this.hass.formatEntityState(s)
    } catch {
      return s.state
    }
  }
  bind(ids, update) {
    const i = this.effects.push({ ids: [ids].flat().filter(Boolean), update }) - 1
    return 'data-bind="' + i + '"'
  }
  text(ids, read, cls = '') {
    const bind = this.bind(ids, (el) => {
      const value = String(read())
      if (el.textContent !== value) el.textContent = value
    })
    return `<span class="${cls}" ${bind}></span>`
  }
  value(id) {
    return (
      this.text(id, () => metric(this.hass, id, this.metricPrefix)[0], 'value') +
      this.text(id, () => metric(this.hass, id, this.metricPrefix)[1], 'unit')
    )
  }
  native(card) {
    return `<div class="native" data-native="${this.nativeConfigs.push(card) - 1}"></div>`
  }
  async attachCards() {
    const batch = this.nativeConfigs
    if (!batch.length) return
    let helpers
    try {
      helpers = await window.loadCardHelpers()
    } catch {}
    if (batch !== this.nativeConfigs) return
    for (const host of this.root.querySelectorAll('[data-native]')) {
      const spec = batch[Number(host.dataset.native)]
      try {
        const card = helpers.createCardElement(spec)
        card.hass = this.hass
        host.append(card)
        this.childrenHA.push(card)
      } catch {
        host.textContent = '此卡片加载失败，请刷新页面'
      }
    }
  }
  sync(force) {
    if (!this.effects || !this.isConnected) return
    const clock = new Date(),
      hour = clock.getHours()
    const night =
      this.theme === 'dark' ||
      (this.theme === 'auto' && (this.hass.themes?.darkMode || hour >= 20 || hour < 6))
    this.toggleAttribute('dark', !!night)
    if (this.dataset.color !== this.palette) this.dataset.color = this.palette
    if (this.config.path === 'automations' && this.hass.states !== this.lastStates) {
      const signature = JSON.stringify(
        ruleIndex(this.hass.states, this.config, this.hass.user?.is_admin),
      )
      if (signature !== this.ruleSignature) {
        const input = this.root.querySelector('.rule-search input')
        const cursor = this.root.activeElement === input ? input.selectionStart : null
        this.render()
        if (cursor != null) {
          const search = this.root.querySelector('.rule-search input')
          search.focus()
          search.setSelectionRange(cursor, cursor)
        }
        return
      }
    }
    if (this.config.path === 'codex') syncAutoResume(this)
    const prev = this.lastStates
    for (const effect of this.effects) {
      if (force || !prev || effect.ids.some((id) => prev[id] !== this.hass.states[id]))
        effect.update(effect.el)
    }
    this.lastStates = this.hass.states
    for (const child of this.childrenHA) child.hass = this.hass
    if (this.plot && initialized()) this.drawTrend()
  }
  async drawTrend() {
    const chart = this.plot
    if (Date.now() - chart.updated < 60000) return
    chart.updated = Date.now()
    const end = Date.now() / 1000
    try {
      const result = await this.hass.callWS({
        type: 'history/history_during_period',
        start_time: new Date((end - 3600) * 1000).toISOString(),
        entity_ids: chart.ids,
        minimal_response: true,
        no_attributes: true,
      })
      if (this.plot !== chart) return
      const lines = trend(
        chart.ids.map((id) => result[id] || []),
        end,
      )
      chart.el
        .querySelectorAll('path')
        .forEach((path, i) => path.setAttribute('d', lines?.[i] || ''))
      chart.el.querySelector('small').textContent = lines ? '过去 1 小时' : '等待采样'
    } catch {
      chart.el.querySelector('small').textContent = '历史暂不可用'
    }
  }
  readAppearance() {
    try {
      const mode = localStorage.getItem('feng-home-mode')
      const palette = localStorage.getItem('feng-home-palette')
      this.theme = Object.hasOwn(themes, mode) ? mode : 'auto'
      this.palette = Object.hasOwn(palettes, palette) ? palette : 'blue'
    } catch {
      this.theme ??= 'auto'
      this.palette ??= 'blue'
    }
  }
  appearance() {
    const choices = (op, options) =>
      Object.entries(options)
        .map(([key, [name, glyph]]) => {
          const visual = op === 'mode' ? icon(glyph) : `<i data-color="${key}"></i>`
          const attr = this.bind([], (el) =>
            el.setAttribute(
              'aria-pressed',
              String(key === (op === 'mode' ? this.theme : this.palette)),
            ),
          )
          return action(op, key, visual + esc(name), 'sample', attr)
        })
        .join('')
    return `<dialog class="appearance" aria-label="外观">
      <div class="row"><h2>外观</h2>${action('close', '', icon('close'), 'dismiss', 'aria-label="关闭外观"')}</div>
      <small>明暗模式</small><div class="samples">${choices('mode', themes)}</div>
      <small>强调色</small><div class="samples colors">${choices('palette', palettes)}</div>
      <div class="row foot"><small>仅保存在当前浏览器</small>${action('close', '', '完成', 'done')}</div>
    </dialog>`
  }
  render() {
    this.clearAdjustments()
    this.root.querySelectorAll('dialog[open]').forEach((dialog) => dialog.close())
    this.effects = []
    this.nativeConfigs = []
    this.childrenHA = []
    this.plot = null
    this.readAppearance()
    const { path } = this.config
    const warnings = this.issues?.length
      ? `<details class="device-warning"><summary>设备配置提示 · ${this.issues.length}</summary>
      ${this.issues.map((note) => `<p>${esc(note)}</p>`).join('')}</details>`
      : ''
    const body = warnings + this[path]()
    const fridgeDialog =
      this.config.fridge && ['rooms', 'overview'].includes(path)
        ? `<dialog class="fridge-dialog" aria-label="海尔冰箱">${this.refrigerator('dialog')}<div class="notice" role="status"></div></dialog>`
        : ''
    const theme = this.bind([], (el) => {
      const [label, glyph] = themes[this.theme]
      if (el.dataset.mode !== this.theme) {
        el.dataset.mode = this.theme
        el.innerHTML = icon(glyph) + '<span>外观</span>'
      }
      el.setAttribute('aria-label', '外观 · ' + label + ' · ' + palettes[this.palette][0])
    })
    const rules = path === 'automations'
    const codex = path === 'codex'
    const nav = codex
      ? go('overview', icon('home-outline') + '我的家') + go('ops', icon('server-network') + '运维') +
        action('rule-top', '', icon('console') + 'Codex', '', 'aria-current="page"')
      : rules
      ? this.ruleNavigation()
      : Object.keys(pages)
          .filter((k) => k !== 'automations' && k !== 'codex')
          .map((k) =>
            go(k, icon(pages[k][1]) + pages[k][0], '', path === k ? 'aria-current="page"' : ''),
          )
          .join('')
    const codexLink = path === 'ops' && this.config.codex && this.hass.user?.is_admin
      ? go(this.config.codex, icon('console') + 'Codex', 'cx-link') : ''
    const pageTools = codex
      ? go('ops',icon('server-network') + '运维','cx-link') +
        '<button class="settings cx-refresh" aria-label="刷新 Codex" data-cx="refresh">'+icon('refresh')+'</button>'
      : rules ? this.ruleActions() : go('/config/dashboard', icon('cog-outline'), 'settings', 'aria-label="设置"')
    this.root.innerHTML = `<style>${style}</style><main class="${rules ? 'rule-page' : codex ? 'codex-page' : ''}"><div class="wrap">
      <header><div class="brand">${go('overview', icon('home-heart'), 'logo', 'aria-label="返回首页"')}
        <h1>${path === 'overview' ? '我的家' : pages[path][0]}</h1></div>
        <div class="tools">${path === 'ops' ? this.freshness() + codexLink : ''}${action('theme', '', '', 'theme', theme + ' aria-haspopup="dialog"')}
        ${pageTools}</div></header>
      ${body}</div>${this.appearance()}${fridgeDialog}<nav aria-label="常用页面">${nav}</nav><div class="notice" role="status"></div></main>`
    this.root.querySelectorAll('[data-bind]').forEach((el) => {
      this.effects[+el.dataset.bind].el = el
    })
    if (rules) {
      const input = this.root.querySelector('.rule-search input')
      input.value = this.ruleQuery || ''
      input.addEventListener('input', () => {
        this.ruleQuery = input.value
        this.filterRules()
      })
    }
    if (this.plot) this.plot.el = this.root.querySelector('.plot')
    this.sync(true)
    refreshHermes(this)
    refreshCodex(this)
    this.attachCards()
    if (path === 'rooms') this.locateRoom()
    this.restorePosition()
  }
  // HA 返回上一页时可能复用同一个卡片实例，只触发重新挂载。
  restorePosition() {
    const path = this.config.path
    cancelAnimationFrame(this.restoreFrame)
    const position = history.state?.fengScroll
    if (position?.path === path && position.top > 0) {
      this.restoreFrame = requestAnimationFrame(() => {
        const wrap = this.root.querySelector('.wrap')
        if (!wrap || !this.isConnected) return
        wrap.scrollTop = position.top
        const target = [...wrap.querySelectorAll('[data-do=go]')].find(
          (el) => el.dataset.key === position.link && el.offsetWidth,
        )
        target?.focus({ preventScroll: true })
      })
    }
  }
  freshness() {
    const id = this.metricPrefix + 'telemetry'
    return `<div class="fresh" ${this.bind(id, (el) => {
      const t = number(this.raw(id)),
        seconds = t === null ? Infinity : Math.max(0, Date.now() / 1000 - t)
      el.classList.toggle('late', seconds > 180)
      el.textContent = !t
        ? '等待采集'
        : seconds > 180
          ? '数据已过期'
          : seconds < 60
            ? '刚刚更新'
            : Math.floor(seconds / 60) + ' 分钟前'
    })}></div>`
  }

  gamePanel() {
    const settings = this.config.minecraft
    if (!settings?.prefix) return ''
    const id = (key) => settings.prefix + key
    const clock = id('telemetry')
    const deps = [clock, id('status')]
    const attrs = () => this.hass.states[clock]?.attributes || {}
    const status = () => gameStatus(this.raw(clock), this.raw(id('status')))
    const available = () => ['在线', '空闲'].includes(status())
    const badge = info(
      id('status'),
      this.text(deps, status),
      'game-state',
      this.bind(deps, (el) => {
        el.classList.toggle('problem', !available())
      }),
    )
    const fields = [
      ['players', '在线玩家'],
      ['tps', 'TPS'],
      ['mspt', '每刻耗时'],
      ['mem', '容器内存'],
      ['heap', '堆内存'],
      ['cpu', 'CPU 配额占用'],
      ['ping', '本机响应'],
      ['uptime', '运行时长'],
    ]
    const cells = (items) => items
      .map(([key, label]) => {
        const entity = id(key)
        const value = this.text([...deps, entity], () => {
          if (!available()) return '—'
          return gameMetric(key, this.raw(entity), attrs())
        })
        return info(
          entity,
          '<small>' + label + '</small><strong>' + value + '</strong>',
          'game-value',
        )
      })
      .join('')
    const version = this.text(
      deps,
      () => (available() ? attrs().version || 'Java 版' : 'Java 版'),
      'game-version',
    )
    const address = settings.address
      ? action(
          'copy-game',
          settings.address,
          '<span>' + esc(settings.address) + '</span>' + icon('content-copy'),
          'game-copy',
          'aria-label="复制服务器地址"',
        )
      : ''
    return box(
      `<div class="game-header"><h2>${icon('cube-outline')}Minecraft</h2>${badge}${version}${address}</div>`,
      '<div class="game-grid">' + cells(fields.slice(0, 4)) + '</div>' +
        '<details class="hm-info"><summary>性能详情' + icon('chevron-down') + '</summary>' +
        '<div class="game-grid">' + cells(fields.slice(4)) + '</div></details>',
      'game-panel',
    )
  }

  usagePanel(prefix) {
    const id = prefix + 'ops'
    const periods = { day: '今日', week: '本周', month: '本月' }
    const tabs = Object.entries(periods).map(([key, label]) =>
      action('period', key, label, '', 'aria-pressed="false"'),
    ).join('')
    const group = (key, name) => {
      const direction = (k, label) => info('', '<small>' + label + '</small><b></b>',
        'flow-direction', 'data-flow="' + k + '"')
      return `<div class="flow-group ${key}">
        <div class="row"><b>${name}</b><strong></strong></div>
        <div class="flow-pair">${direction('rx', '下载')}${direction('tx', '上传')}</div>
        <small class="flow-note"></small></div>`
    }
    const bind = this.bind([id, ...Object.keys(periods).flatMap((p) =>
      ['wan_rx', 'wan_tx', 'proxy_rx', 'proxy_tx'].map((suffix) => prefix + p + '_' + suffix),
    )], (el) => {
      const key = this.period || 'day'
      const period = this.hass.states[id]?.attributes[key]
      for (const btn of el.querySelectorAll('[data-do=period]'))
        btn.setAttribute('aria-pressed', String(btn.dataset.key === key))
      const format = (bytes) => bytes == null ? '—' : amount(bytes).join(' ')
      for (const source of ['wan', 'proxy']) {
        const root = el.querySelector('.' + source)
        const data = flowReading(period?.[source])
        root.querySelector('strong').textContent = format(data.total)
        root.querySelector('.flow-note').textContent = data.note
        for (const btn of root.querySelectorAll('[data-flow]')) {
          const field = btn.dataset.flow
          const sensor = prefix + key + '_' + source + '_' + field
          btn.dataset.key = sensor
          btn.disabled = !this.hass.states[sensor]
          btn.querySelector('b').textContent = format(data[field])
          btn.setAttribute('aria-label', periods[key] + (source === 'wan' ? '宽带' : '代理') + btn.textContent)
        }
      }
      const heading = key === 'day' ? '分时明细' : '每日明细'
      el.querySelector('summary span').textContent = heading
      const rows = flowHistory(period?.series)
      const peak = Math.max(1, ...rows.map((r) => r.wan || 0))
      const table = el.querySelector('tbody')
      table.innerHTML = rows.map(({ label, wan, proxy }) =>
        `<tr><th scope="row">${esc(label)}</th><td style="--size:${clamp(100 * wan / peak)}%">${format(wan)}</td><td>${format(proxy)}</td></tr>`,
      ).join('') || '<tr><td colspan="3">等待采集</td></tr>'
    })
    return `<section class="panel usage sky" ${bind}>
      ${title('网络流量', 'wan', '<div class="periods" role="group" aria-label="统计周期">' + tabs + '</div>')}
      <div class="flow-grid" aria-live="polite">${group('wan', '宽带合计')}${group('proxy', '代理估算')}</div>
      <div class="flow-bottom">
      <details><summary><span></span>${icon('chevron-down')}</summary>
      <small>代理含协议开销和测速，可能与账单不同。</small><table><thead><tr><th>时段</th><th>宽带合计</th><th>代理估算</th></tr></thead><tbody></tbody></table>
      </details></div></section>`
  }

  equipment(prefix) {
    const id = prefix + 'ops'
    const fresh = () => freshSample(this.raw(id))
    const read = (key) => {
      const data = this.hass.states[id]?.attributes[key]
      return fresh() && data?.online ? data : {}
    }
    const pc = () => read('pc'), ap = () => read('ap')
    const value = (n, unit = '', digits = 1) =>
      number(n) == null ? '—' : Number(Number(n).toFixed(digits)) + unit
    const text = (reader) => this.text(id, reader)
    const status = (key) => `<small class="feed-status" ${this.bind(id, (el) => {
      const ok = read(key).online
      el.textContent = ok ? '在线' : fresh() ? '采集离线' : '数据过期'
      el.classList.toggle('problem', !ok)
    })}></small>`
    const line = (name, reader, sensor) => {
      const html = '<span>' + name + '</span><b>' + text(reader) + '</b>'
      return sensor ? info(prefix + sensor, html, 'row feed-row') : '<div class="row feed-row">' + html + '</div>'
    }
    const more = (label, rows) =>
      `<details><summary>${label}${icon('chevron-down')}</summary>${rows}</details>`
    const tile = (name, sensor, reader, note, level) =>
      info(prefix + sensor, `<small>${name}</small><strong>${text(reader)}</strong>
        <small>${text(note)}</small><span class="bar"><i ${this.bind(id, (el) => {
          el.style.width = clamp(number(level()) || 0) + '%'
        })}></i></span>`, 'feed-tile')
    const band = (key, label) => {
      const radio = () => ap()['wifi' + key] || {}
      const sensor = 'ap_' + key + '_'
      return `<div class="band">${tile(label, sensor + 'count',
        () => value(radio().count, ' 台'),
        () => radio().channel ? '信道 ' + radio().channel + ' · ' + value(radio().width, ' MHz') : '信道未知',
        () => radio().busy)}
        ${line('信道忙碌', () => value(radio().busy, '%'), sensor + 'busy')}
        ${line('平均信号', () => value(radio().signal, ' dBm'), sensor + 'signal')}</div>`
    }
    const bands = ['24', '5'].map((key) => {
      const radio = () => ap()['wifi' + key] || {}
      const label = key === '24' ? '2.4 GHz' : '5 GHz'
      return line(label + ' 最弱信号', () => value(radio().weakest, ' dBm')) +
        line(label + ' 底噪', () => value(radio().noise, ' dBm')) +
        line(label + ' 发射功率', () => value(radio().power, ' dBm'))
    }).join('')
    const uptime = (source) => () => number(source().uptime) == null ? '—' : duration(source().uptime)
    const accessPoint = box(title('无线 AP', 'access-point', status('ap')),
      `<div class="feed-grid">${band('24', '2.4 GHz')}${band('5', '5 GHz')}</div>` +
      line('AP 延迟', () => value(ap().ping, ' ms', 2), 'ap_ping') +
      line('芯片温度', () => value(ap().temp, ' °C'), 'ap_temp') +
      more('无线与系统详情', line('运行时长', uptime(ap)) +
        line('内存占用', () => value(ap().ram, '%'), 'ap_ram') +
        line('1 分钟负载', () => value(ap().load, '', 2)) + bands), 'feed ap-feed')
    const chip = (key, label, temp) => tile(label, 'pc_' + key,
      () => value(pc()[key], '%'), () => value(pc()[temp], ' °C'), () => pc()[key])
    const network = (key) => () => number(pc()[key]) == null ? '—' : speed(pc()[key]).join(' ')
    const screens = `<div class="screen-list" ${this.bind(id, (el) => {
      const list = pc().screens
      el.innerHTML = Array.isArray(list) ? list.map((s) =>
        `<div class="row feed-row"><span>${esc(s.port)}</span><b>${esc(s.width)}×${esc(s.height)} · ${esc(s.hz)} Hz</b></div>`,
      ).join('') : ''
    })}></div>`
    const desktop = box(title('电脑', 'desktop-tower-monitor', status('pc')),
      `<div class="feed-grid">${chip('cpu', 'CPU', 'temperature')}${chip('gpu', 'GPU', 'gpu_temp')}</div>` +
      line('内存占用', () => value(pc().ram, '%'), 'pc_ram') +
      line('磁盘可用', () => value(pc().disk, ' GiB'), 'pc_disk') +
      this.displayPanel() +
      more('硬件与显示详情', line('运行时长', uptime(pc)) +
        line('1 分钟负载', () => value(pc().load, '', 2)) +
        line('CPU 温度', () => value(pc().temperature, ' °C'), 'pc_temperature') +
        line('GPU 温度', () => value(pc().gpu_temp, ' °C'), 'pc_gpu_temp') +
        line('内存容量', () => value(pc().ram_size, ' GiB')) +
        line('显卡', () => pc().gpu_name || '—') +
        line('显存', () => pc().vram_size ? value(pc().vram) + ' / ' + value(pc().vram_size, ' GiB') : '—', 'pc_vram') +
        line('硬盘温度', () => value(pc().ssd, ' °C'), 'pc_ssd') +
        line('有线链路', () => value(pc().link, ' Mbit/s')) +
        line('下载', network('down'), 'pc_down') + line('上传', network('up'), 'pc_up') + screens), 'feed pc-feed')
    return `<div class="split equipment">${accessPoint}${desktop}</div>`
  }

  ops() {
    const all = this.config.groups.flatMap((group) => group.items)
    const sensors = new Map(
      all.filter((c) => c.entity).map((c) => [keyOf(c.entity, this.metricPrefix), c.entity]),
    )
    const id = (key) => sensors.get(key)

    const item = (key) => {
      const [glyph, label] = display[key],
        entity = id(key)
      const binding = this.bind(entity, (el) => {
        const v = this.raw(entity)
        el.classList.toggle('unready', unavailable(v))
        el.classList.toggle('problem', ['online', 'control', 'v6'].includes(key) && number(v) === 0)
      })
      if (key === 'containers' && canManage(this.hass)) {
        return action('containers', entity,
          `<span class="metric-key">${icon(glyph)}${label}</span>
           <strong>${this.value(entity)}</strong><span class="ct-enter">管理${icon('chevron-right')}</span>`,
          'metric ct-entry', binding + ' aria-haspopup="dialog" aria-expanded="false"')
      }
      return info(
        entity,
        `<span class="metric-key">${icon(glyph)}${label}</span>
        <strong>${this.value(entity)}</strong>`,
        'metric',
        binding,
      )
    }
    const list = (keys) => '<div class="metrics">' + keys.map(item).join('') + '</div>'
    const primary = (k, caption) =>
      info(id(k), `<small>${caption}</small><strong>${this.value(id(k))}</strong>`, 'primary')
    const meter = (key, label) => {
      const entity = id(key)
      return info(
        entity,
        `<div class="row"><span>${label}</span><b>${this.value(entity)}</b></div>
        <div class="bar"><i ${this.bind(entity, (el) => (el.style.width = clamp(number(this.raw(entity)) || 0) + '%'))}></i></div>`,
        'meter',
      )
    }
    const ring = info(
      id('ram'),
      `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43"/>
      <circle cx="50" cy="50" r="43" pathLength="100" ${this.bind(id('ram'), (el) => el.setAttribute('stroke-dasharray', clamp(number(this.raw(id('ram'))) || 0) + ' 100'))}/></svg>
      <span><b>${this.value(id('ram'))}</b><small>内存</small></span>`,
      'ring',
    )
    const battery = info(
      id('battery'),
      `<div class="cell" ${this.bind(id('battery'), (el) => {
        const level = number(this.raw(id('battery')))
        el.style.setProperty('--level', clamp(level || 0) + '%')
        el.classList.toggle('low', level != null && level < 20)
      })}><i></i></div>`,
      'charge',
      'aria-label="查看电量历史"',
    )
    this.plot = { ids: [id('down'), id('upload')], updated: 0 }
    const network = `<div class="traffic">${primary('down', '↓ 下载')}${primary('upload', '↑ 上传')}</div>
      <div class="plot"><svg viewBox="0 0 300 54" preserveAspectRatio="none" aria-hidden="true"><path/><path/></svg><small>过去 1 小时</small></div>`
    const details = (label) =>
      action(
        'details',
        label,
        '<span>详情</span>' + icon('chevron-down'),
        'details',
        'aria-expanded="false" aria-label="' + esc(label) + '详细指标"',
      )
    const host = box(
      title(this.config.hostName || '主机', 'cellphone', details('主机')),
      `<div class="showcase"><div>${primary('cpu', 'CPU 温度')}<small>${esc(this.config.hostDescription || '')}</small></div>${ring}</div>` +
        list(['disk', 'wifi', 'load', 'uptime', 'containers', 'control']),
      'machine primary-tone',
    )
    const power = box(
      title('供电与电池', 'lightning-bolt-outline', details('电池')),
      `<div class="showcase"><div>${primary('battery', '当前电量')}
      <small>${this.text(id('current'), () => {
        let n = number(this.raw(id('current')))
        return n == null ? '电流未知' : n > 0 ? '电池充电中' : n < 0 ? '电池放电中' : '净电流为零'
      })}</small></div>${battery}</div>` +
        list(['temp', 'online', 'voltage', 'current', 'usb', 'limit']),
      'machine gold',
    )
    const router = box(
      title('软路由', 'router-wireless', details('网络')),
      `<div class="showcase network">${network}</div>` +
        list(['router_temp', 'router_ram', 'router_load', 'router_up', 'leases', 'v6']),
      'machine sky',
    )

    const graphs = this.config.groups
      .filter((g) => g.items.some((c) => c.type === 'history-graph'))
      .map((g) =>
        box(
          title(g.title === '今日流量与延迟' ? '网络延迟 · 6 小时' : g.title, g.icon),
          this.native(g.items.find((c) => c.type === 'history-graph')),
        ),
      )
    const prefix = this.config.operations?.prefix
    const extended = prefix ? this.usagePanel(prefix) + this.equipment(prefix) : ''
    const latency = ['gateway_ms', 'internet_ms']
    const traffic = box(
      title(prefix ? '网络质量' : '今日流量与延迟', 'wan'),
      '<div class="totals">' +
        (prefix ? latency : ['daily_rx', 'daily_tx', ...latency])
          .map((k) => primary(k, display[k][1]))
          .join('') +
        '</div>' +
        meter('router_ram', '软路由内存'),
      'sky',
    )
    const backup = box(
      title('加密备份', 'shield-check-outline', go('/config/backup', '管理备份', 'link')),
      list([...sensors.keys()].filter((k) => k.startsWith('backup_'))),
      'primary-tone',
    )
    return `${hermesPanel(this)}${this.gamePanel()}<div class="machines">${host}${power}${router}</div>${extended}<div class="split">${traffic}${backup}</div>
      ${heading('运行趋势')}<div class="grid charts">${graphs.join('')}</div>`
  }
  climate(card) {
    const { entity: id, name } = card
    const tag = this.bind(id, (el) => {
      const state = this.raw(id)
      el.classList.toggle('hot', state === 'heat')
      el.classList.toggle('cool', ['cool', 'dry', 'fan_only', 'auto'].includes(state))
      el.classList.toggle('unready', unavailable(state))
      el.querySelector('.ac-tools').hidden = unavailable(state) || state === 'off'
      el.querySelector('.ac-fan').hidden = !optionsFor(this.hass.states[id], 'fan').length
      el.querySelector('.ac-adjust').hidden =
        !['cool', 'heat', 'heat_cool'].includes(state) ||
        number(this.hass.states[id]?.attributes.temperature) == null
    })
    const detail = this.text(id, () => {
      if (this.busy.has(id)) return '等待确认'
      if (this.adjusting.has(id)) return '正在调温…'
      if (unavailable(this.raw(id))) return this.fmt(id)
      const a = this.hass.states[id].attributes
      if (this.raw(id) === 'off')
        return a.temperature == null ? '已关闭' : '已关 · 设定 ' + a.temperature + '°C'
      return a.current_temperature == null
        ? this.fmt(id)
        : '空调测温 ' + a.current_temperature + '°C'
    })
    const step = (dir, glyph, label) =>
      action(
        dir,
        id,
        icon(glyph),
        'ac-step',
        `aria-label="${esc(name + label)}" data-label="${esc(name)}" ${this.bind(id, (el) => {
          el.disabled =
            this.busy.has(id) || stepTarget(this.hass.states[id], dir === 'warmer' ? 1 : -1, this.adjusting.get(id)?.target) == null
        })}`,
      )
    const temp = this.choice(id, name + '设定温度', 'temperature')
    return `<div class="ctrl climate" ${tag}><div class="ac-top">
      ${info(id, `<i>${icon(card.icon || 'air-conditioner')}</i><div><b>${esc(name)}</b><small>${detail}</small></div>`, 'ctrl-main')}
      ${this.choice(id, name + '模式', 'mode')}${this.power(id, name)}
      </div><div class="ac-tools">
      <div class="ac-adjust">${step('cooler', 'minus', '降低设定温度')}<b>${temp}</b>${step('warmer', 'plus', '提高设定温度')}</div>
      <div class="ac-fan">${icon('fan')}${this.choice(id, name + '风速', 'fan')}</div></div></div>`
  }
  control(card) {
    const id = card.entity,
      name = card.name || card.primary
    const domain = id.split('.')[0]
    if (domain === 'climate') return this.climate(card)
    const light = this.lamps.has(id)
    const pick = domain === 'select'
    const toggle = ['switch', 'light', 'automation'].includes(domain)
    const guard =
      domain === 'automation' ? 'automation' : card.guard || (this.meters[id] ? 'socket' : '')
    const detail = this.text([id, this.meters[id]], () => {
      if (this.busy.has(id)) return '等待确认'
      if (light && !guard && toggle && ['on', 'off'].includes(this.raw(id))) return ''
      if (pick && !unavailable(this.raw(id))) return ''
      const watts = this.powerReading(id)
      if (watts && this.raw(id) === 'on') return watts
      if (domain === 'event' && !unavailable(this.raw(id))) {
        const time = new Date(this.raw(id))
        if (Number.isFinite(+time))
          return new Intl.DateTimeFormat('zh-CN', {
            month: 'numeric',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
            timeZone: this.hass.config?.time_zone,
          }).format(time)
      }
      return this.fmt(id)
    })
    const mark = this.bind(id, (el) => {
      const state = this.raw(id)
      el.classList.toggle('lit', state === 'on' && light)
      const lamp = light && el.querySelector('.lamp-switch ha-icon')
      if (lamp) lamp.setAttribute('icon', state === 'on' ? 'mdi:lightbulb-on' : 'mdi:lightbulb-outline')
      el.classList.toggle('unready', unavailable(state))
    })
    if (light && toggle && !guard) {
      const face = `<i>${icon('power')}</i><span><b>${esc(name)}</b><small>${detail}</small></span>`
      const more = info(id, icon('dots-horizontal'), 'lamp-more', `aria-label="${esc(name)}详情"`)
      return `<div class="ctrl lamp direct-lamp" ${mark}>${this.power(id, name, '', face)}${more}</div>`
    }
    const input = pick
      ? this.choice(id, name, 'option', guard)
      : toggle
        ? this.power(id, name, guard)
        : ''
    const glyph = card.icon === 'mdi:pendant-light' ? 'ceiling-light-outline' : card.icon
    return `<div class="ctrl ${light ? 'lamp' : ''} ${pick ? 'picker' : ''}" ${mark}>
      ${info(id, `<i>${icon(glyph)}</i><div><b>${esc(name)}</b><small>${detail}</small></div>`, 'ctrl-main')}${input}</div>`
  }
  section(group) {
    const blocks = []
    let controls = []
    function flush() {
      if (controls.length) blocks.push('<div class="controls">' + controls.join('') + '</div>')
      controls = []
    }
    for (const item of group.items) {
      if (item.type === 'tile') controls.push(this.control(item))
      else {
        flush()
        blocks.push(this.native(item))
      }
    }
    flush()
    return box(title(group.title, group.icon), blocks.join(''))
  }
  measure(id, unit) {
    return this.text(id, () => {
      const n = number(this.raw(id))
      return n == null ? this.fmt(id) : n + unit
    })
  }
  roomHeader(room, expand) {
    const label = room.title
    const history = (id, label, unit) =>
      info(
        id,
        this.measure(id, unit) + icon('chart-line'),
        'room-stat',
        `aria-label="${esc(room.title + label)}记录" title="查看${label}记录"`,
      )
    const voice =
      expand && room.voiceHint
        ? `<button class="voice" type="button" data-do="voice" data-key="${esc(room.voiceHint)}" title="${esc(room.voiceHint)}">${icon('microphone-outline')}天猫精灵</button>`
        : ''
    const header = expand
      ? `<div class="room-body"><b>${esc(label)}</b>${voice}
      <div class="room-stats">${history(room.temp, '温度', '°C')}${history(room.humidity, '湿度', '%')}</div></div>
      <div class="art">${scene(label)}</div>`
      : `<div class="room-body"><b>${esc(label)} ${icon('chevron-right')}</b>
      <strong>${this.measure(room.temp, '°C')}</strong><small>${icon('water-outline')}${this.measure(room.humidity, '%')}</small></div>
      <div class="art">${scene(label)}</div>`
    const attr = this.bind(room.lamps, (el) => {
      const lit = room.lamps.some((id) => this.raw(id) === 'on')
      if (lit !== el.classList.contains('lit')) {
        el.classList.toggle('lit', lit)
        el.querySelector('.art').innerHTML = scene(label, lit)
      }
    })
    const cls = 'room room-' + room.index
    return expand
      ? `<div class="${cls}" ${attr}>${header}</div>`
      : go('rooms?room=' + room.index, header, cls, attr)
  }

  refrigerator(layout = 'full') {
    const f = this.config.fridge
    if (!f) return ''
    const full = layout === 'full' || layout === 'dialog'
    const zones = f.zones
      .map(({ name, temperature, target }) => {
        const reading = this.text(temperature, () => {
          const n = number(this.raw(temperature))
          return n == null ? this.fmt(temperature) : n + '°C'
        })
        let setting = ''
        if (full) {
          setting = target.startsWith('select.')
            ? '<div class="setpoint">设定' +
              this.choice(target, name + '室档位', 'option') +
              '</div>'
            : info(
                target,
                this.text(target, () => {
                  const value = this.raw(target)
                  return unavailable(value)
                    ? this.fmt(target)
                    : '设定 ' + optionLabel(value).replace(/^\+/, '')
                }),
                'setpoint',
              )
        }
        return `<div>${info(temperature, esc(name) + '<strong>' + reading + '</strong>', 'zone-temp')}${setting}</div>`
      })
      .join('')
    const modes = full
      ? '<div class="cold-modes">' +
        f.modes
          .map(({ name, entity }) => {
            const writable = entity.startsWith('switch.')
            const current = this.text(entity, () =>
              this.busy.has(entity) ? '等待确认' : this.fmt(entity),
            )
            return `<div class="mode" ${this.bind(entity, (el) => el.classList.toggle('active', this.raw(entity) === 'on'))}>
       ${info(entity, esc(name) + current)}${writable ? this.power(entity, name + '模式') : ''}</div>`
          })
          .join('') +
        '</div>'
      : ''
    const link =
      layout === 'dialog'
        ? action('close', '', icon('close'), 'dismiss', 'aria-label="关闭冰箱面板"')
        : !full
          ? action(
              'fridge',
              '',
              '调节' + icon('chevron-right'),
              'link',
              'aria-label="调节冰箱" aria-haspopup="dialog"',
            )
          : this.hass.user?.is_admin && f.device
            ? go('/config/devices/device/' + f.device, '设备详情' + icon('chevron-right'), 'link')
            : ''
    return box(
      title('海尔冰箱', 'fridge-outline', link),
      '<div class="zones">' +
        zones +
        '</div>' +
        modes +
        (layout === 'dialog'
          ? go('camera', '进入厨房' + icon('chevron-right'), 'link kitchen-link')
          : ''),
      'fridge fridge-' + (full ? 'full' : layout),
    )
  }
  displayPanel() {
    const screen = this.config.display
    if (!screen?.sensor || !screen.button) return ''
    const { sensor, button, wake_button: wakeButton, name = '电脑显示器' } = screen
    const attr = this.bind([sensor, button, wakeButton], (panel) => {
      const reading = this.hass.states[sensor]
      const { mode, detail, label, action: op } = displayState(
        reading,
        this.hass.states[button],
        this.hass.states[wakeButton],
      )
      const busy = this.busy.has(sensor)
      const target = panel.querySelector('.display-action')
      const picture = panel.querySelector('.display-art')
      const count = String(reading?.attributes?.screens ?? 0)
      if (picture.dataset.count !== count) {
        picture.dataset.count = count
        picture.innerHTML = displayArt(Number(count))
      }
      panel.dataset.state = mode
      panel.querySelector('.display-readout').textContent = busy ? '正在确认显示状态' : detail
      const hint = panel.querySelector('.display-hint')
      hint.hidden = busy || !op
      hint.textContent = op === 'wake' ? '也可用鼠标或键盘唤醒' : '只熄屏，电脑继续运行'
      target.disabled = busy || !op
      target.setAttribute('aria-busy', String(busy))
      target.dataset.do = op || ''
      target.title = op === 'wake' ? '仅唤醒显示器' : op === 'blank' ? '仅熄灭显示器' : detail
      const glyph = target.querySelector('ha-icon')
      const next = op === 'wake' ? 'mdi:monitor' : 'mdi:monitor-off'
      if (glyph.getAttribute('icon') !== next) glyph.setAttribute('icon', next)
      target.querySelector('span').textContent = busy ? '处理中' : label
    })
    const body = `<span class="display-art" aria-hidden="true"></span>
      <span class="display-copy"><b>${esc(name)}</b><small role="status" class="display-readout"></small></span>`
    return `<section class="panel display-panel" ${attr}>
      ${info(sensor, body, 'display-info')}
      <small class="display-hint"></small>
      ${action('', sensor, icon('monitor-off') + '<span></span>', 'display-action', `disabled data-label="${esc(name)}"`)}</section>`
  }
  overview() {
    const { rooms, lights, assist, weather, camera, system, backup, batteries, climate, activity } =
      this.config
    const lightIds = lights.map((c) => c.entity)
    const summary = this.text(lightIds, () => {
      const n = lightIds.filter((id) => this.raw(id) === 'on').length
      const lost = lightIds.filter((id) => unavailable(this.raw(id))).length
      return lost ? n + ' 盏亮 · ' + lost + ' 盏未连接' : n ? n + ' 盏灯亮着' : '全部已关'
    })
    const now = () => new Date()
    const greet = this.text([], () => {
      const h = now().getHours()
      return (
        (h < 6 ? '夜深了' : h < 11 ? '早上好' : h < 14 ? '午安' : h < 18 ? '下午好' : '晚上好') +
        (this.config.greetingName ? '，' + this.config.greetingName : '')
      )
    })
    const date = this.text([], () =>
      now().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }),
    )
    const forecast = this.text(weather, () => {
      const a = this.hass.states[weather]?.attributes
      return (
        this.fmt(weather) +
        (a?.temperature != null ? '  ' + a.temperature + (a.temperature_unit || '°') : '')
      )
    })
    const hero = `<div class="hero">${landscape()}<div class="hero-copy">
      <div class="welcome"><div class="date">${date}</div><div class="greeting">${greet}</div>
      ${info(weather, icon('weather-partly-cloudy') + forecast, 'weather')}</div>
      <div class="assistant">${this.native({ type: 'button', name: '家庭助手', show_icon: false, tap_action: assist })}</div>
    </div></div>`
    const quick = (to, label, detail) =>
      go(
        to,
        `<i>${icon(pages[to][1])}</i><span><b>${label}</b><small>${detail}</small></span>`,
        'quick ' + to,
      )
    const status = this.text(
      batteries.map((c) => c.entity),
      () => {
        const list = batteries.map((c) => number(this.raw(c.entity))).filter((v) => v != null)
        return list.length ? '最低 ' + Math.min(...list) + '%' : '暂无读数'
      },
    )
    const link = (to, label = '全部') => go(to, label + icon('chevron-right'), 'link')
    const shortcuts =
      quick('lights', '灯光', this.text(lightIds, () => lightIds.length + ' 盏灯')) +
      quick(
        'camera',
        '厨房画面',
        this.text(camera, () => this.fmt(camera)),
      ) +
      quick('environment', '环境', rooms.length + ' 个房间') +
      quick('batteries', '电池', status) +
      quick(
        'ops',
        '运维',
        this.text(
          this.metricPrefix + 'down',
          () => '↓ ' + metric(this.hass, this.metricPrefix + 'down', this.metricPrefix).join(' '),
        ),
      )
    const devices = (name, glyph, cards, path) =>
      box(
        title(name, glyph, path ? link(path) : ''),
        '<div class="controls">' + cards.map((c) => this.control(c)).join('') + '</div>',
      )
    const backupCard = { name: '最近备份', entity: backup, icon: 'backup-restore' }
    const lamps = box(
      title('灯光', 'lightbulb-group-outline', '<small class="lit-count">' + summary + '</small>' + this.allOffButton()),
      '<div class="controls">' + lights.map((card) => this.control(card)).join('') + '</div>',
      'home-lamps',
    )
    const air = box(
      title('空调', 'air-conditioner', this.text(climate.map((c) => c.entity), () => {
        const modes = climate.map((c) => this.raw(c.entity))
        const active = modes.filter((mode) => !unavailable(mode) && mode !== 'off').length
        return active ? active + ' 台开启' : modes.some(unavailable) ? '部分状态未知' : '全部已关'
      }, 'ac-summary')),
      '<div class="controls">' + climate.map((card) => this.control(card)).join('') + '</div>',
      'home-ac',
    )
    return `<div class="home-top">${hero}<div class="shortcuts">${shortcuts}</div></div>
      <div class="home-primary"><div class="home-stack">${lamps}${this.displayPanel()}</div>${air}</div>
      ${heading('房间', link('rooms', '查看全部'))}
      <div class="grid room-grid">${rooms.map((r) => this.roomHeader(r, false)).join('')}</div>
      ${this.refrigerator('compact')}
      ${heading('家庭动态')}
      <div class="split">
        ${devices('门窗与活动', 'door', activity)}
        ${devices('主机与备份', 'server-network', [...system.map((c) => ({ ...c, name: c.primary })), backupCard], 'ops')}
      </div>`
  }
  rooms() {
    // 设备较多的房间排在一起。只依据静态配置分组，跳转和实时读数都不改变排位。
    const fridge = this.config.fridge
    const rooms = this.config.rooms.map((r) => {
      const kitchen = fridge?.room === r.index
      const large = kitchen || r.controls.length > 2
      const devices = r.controls.map((c) => this.control(c)).join('')
      const content =
        this.roomHeader(r, true) +
        `<div class="room-devices"><div class="controls">${devices}</div>${kitchen ? this.refrigerator('room') : ''}</div>`
      const cls = `panel room-panel ${large ? 'large' : 'small'} ${kitchen ? 'kitchen' : ''}`
      return {
        large,
        html: `<section class="${cls}" data-room="${esc(r.index)}" aria-label="${esc(r.title)}">${content}</section>`,
      }
    })
    const filter = (key, text) => action('room-filter', key, esc(text), '', 'aria-pressed="false"')
    const tabs = filter('', '全部') + this.config.rooms.map((r) => filter(r.index, r.title)).join('')
    return (
      '<div class="room-tabs" role="group" aria-label="选择房间">' + tabs + '</div><div class="room-list">' +
      rooms
        .sort((a, b) => Number(b.large) - Number(a.large))
        .map((r) => r.html)
        .join('') +
      '</div>'
    )
  }
  codex() {
    return '<div class="cx-root"><div role="status" class="panel cx-empty">正在读取 Codex…</div></div>'
  }
  ruleActions() {
    if (!this.hass.user?.is_admin) return ''
    return (
      go('/config/automation/dashboard', icon('format-list-bulleted') + '管理规则', 'rule-manage') +
      go(
        '/config/automation/edit/new',
        icon('plus') + '新建',
        'rule-add',
        'aria-label="新建自动化"',
      )
    )
  }
  ruleNavigation() {
    return (
      go('overview', icon('home-outline') + '我的家') +
      action('rule-top', '', icon('robot-outline') + '自动化', '', 'aria-current="page"') +
      this.ruleActions()
    )
  }
  automations() {
    const groups = ruleIndex(this.hass.states, this.config, this.hass.user?.is_admin)
    this.ruleSignature = JSON.stringify(groups)
    const ids = groups.flatMap((g) => g.items.map((c) => c.entity))
    const filter = Object.entries(ruleFilters)
      .map(([id, label]) => action('rule-filter', id, label + '<b></b>', 'rule-filter'))
      .join('')
    const toolbar = `<div class="rule-tools">
      <div class="rule-filters" role="group" aria-label="按启用状态筛选">${filter}</div>
      <label class="rule-search">${icon('magnify')}<input type="search" aria-label="搜索自动化" placeholder="搜索规则或分组" autocomplete="off"></label>
    </div>`
    const row = ({ entity, name, edit, icon: glyph }) => {
      const attrs = () => this.hass.states[entity]?.attributes
      const state = this.text(
        entity,
        () => {
          if (this.busy.has(entity)) return '等待确认'
          const status = ruleStatus(this.hass.states[entity])
          return ['已启用', '已停用'].includes(status) ? '' : status
        },
        'rule-state',
      )
      const time = this.text(entity, () =>
        lastRun(attrs()?.last_triggered, this.hass.config?.time_zone),
      )
      const nameButton = info(
        entity,
        `<i>${icon(glyph)}</i><span><b>${esc(name)}</b><small>${state}</small></span>`,
        'rule-name',
      )
      const history = `<span class="rule-time"><small>上次触发</small>${time}</span>`
      const native = (path, label, ico) =>
        go(
          '/config/automation/' + path + '/' + edit,
          icon(ico) + '<span>' + label + '</span>',
          'rule-action',
          `aria-label="${label}${esc(name)}" title="${label}"`,
        )
      return `<div class="rule-item" data-id="${esc(entity)}">
        ${nameButton}${history}
        ${edit ? native('trace', '追踪', 'chart-timeline-variant') + native('edit', '编辑', 'pencil-outline') : ''}
        ${this.power(entity, name, 'automation')}</div>`
    }
    const list = groups
      .map(
        (g, i) => `<section class="rule-group" data-tone="${i % 3}">
      <h2>${esc(g.title)}<small></small></h2>
      <div class="panel">${g.items.map(row).join('')}</div></section>`,
      )
      .join('')
    const empty = `<div class="panel rule-empty" hidden>${icon(ids.length ? 'magnify' : 'robot-outline')}<b>${ids.length ? '没有匹配的自动化' : '暂无自动化'}</b>
      ${ids.length ? action('rule-reset', '', '清除筛选', 'link') : ''}</div>`
    return (
      toolbar +
      `<div class="rule-list" ${this.bind(ids, () => this.filterRules())}>${list}${empty}</div>`
    )
  }
  filterRules() {
    const root = this.root
    const filter = this.ruleFilter || 'all'
    const query = (this.ruleQuery || '').trim().toLowerCase()
    const counts = { all: 0, on: 0, off: 0, unavailable: 0 }
    for (const group of root.querySelectorAll('.rule-group')) {
      let visible = 0
      const title = group.querySelector('h2').firstChild.textContent
      for (const item of group.querySelectorAll('.rule-item')) {
        const s = this.hass.states[item.dataset.id]
        const state = ruleState(s?.state)
        item.dataset.state = state
        const name = s?.attributes.friendly_name || item.dataset.id
        const hit = (title + ' ' + name + ' ' + item.dataset.id).toLowerCase().includes(query)
        if (hit) {
          counts.all++
          counts[state]++
        }
        item.hidden = !hit || (filter !== 'all' && state !== filter)
        if (!item.hidden) visible++
      }
      group.hidden = !visible
      group.querySelector('h2 small').textContent = visible
    }
    for (const btn of root.querySelectorAll('.rule-filter')) {
      const key = btn.dataset.key
      btn.setAttribute('aria-pressed', String(key === filter))
      btn.querySelector('b').textContent = counts[key]
    }
    root.querySelector('.rule-empty').hidden = counts[filter] > 0
  }
  lights() {
    const ids = this.config.lampIds
    const cards = this.config.groups.flatMap((g) => g.items)
    const fixtures = cards.filter((c) => this.lamps.has(c.entity))
    const linked = cards.filter((c) => !this.lamps.has(c.entity))
    const status = this.text(ids, () => {
      const missing = ids.filter((id) => unavailable(this.raw(id))).length
      const on = ids.filter((id) => this.raw(id) === 'on').length
      return on + ' / ' + ids.length + ' 盏亮着' + (missing ? ' · ' + missing + ' 盏状态未知' : '')
    })
    return (
      box(
        title('灯具', 'lightbulb-group-outline', '<small class="lit-count">' + status + '</small>' + this.allOffButton()),
        `<div class="lighting">${fixtures.map((c) => this.control(c)).join('')}</div>`,
      ) +
      this.displayPanel() +
      (linked.length
        ? `<div class="linked">${this.section({ title: '感应与自动化', icon: 'motion-sensor', items: linked })}</div>`
        : '')
    )
  }
  batteries() {
    const rows = this.config.batteries
    const status = this.text(
      rows.map((c) => c.entity),
      () => {
        const values = rows.map((c) => number(this.raw(c.entity)))
        const low = values.filter((n) => n !== null && n < 20).length
        const missing = values.filter((n) => n === null).length
        const summary = [low && low + ' 台低电量', missing && missing + ' 台无读数'].filter(Boolean)
        return summary.length
          ? summary.join(' · ')
          : values.length
            ? '最低 ' + Math.min(...values) + '%'
            : '暂无设备'
      },
    )
    const items = rows
      .map((c) => {
        const id = c.entity
        const glyph = c.name.includes('门磁')
          ? 'door'
          : c.name.includes('人体')
            ? 'motion-sensor'
            : 'thermometer'
        const mark = this.bind(id, (el) => {
          const n = number(this.raw(id))
          el.style.setProperty('--amount', clamp(n ?? 0) + '%')
          el.classList.toggle('low', n !== null && n < 20)
          el.classList.toggle('unknown', n === null)
          el.style.order = n === null ? -1 : Math.round(n)
        })
        const label = this.text(id, () => {
          const n = number(this.raw(id))
          return n === null ? this.fmt(id) : (n < 20 ? '低电量 · ' : '') + n + '%'
        })
        return info(
          id,
          `<span class="row"><b>${icon(glyph)}${esc(c.name)}</b><strong>${label}</strong></span>
        <span class="bar"><i></i></span>`,
          'panel battery-row',
          mark,
        )
      })
      .join('')
    return `<div class="intro"><div>${icon('battery-medium')}<b>${status}</b></div><small>${rows.length} 台设备 · 低于 20% 提醒</small></div>
      <div class="grid batteries">${items}</div>`
  }
  environment() {
    const readings = this.config.rooms
      .map((r) => {
        const stat = (id, name, glyph, unit) =>
          info(
            id,
            icon(glyph) + this.measure(id, unit),
            'environment-value',
            `title="查看${esc(r.title + name)}记录"`,
          )
        return `<section class="reading"><b>${esc(r.title)}</b>
        ${stat(r.temp, '温度', 'thermometer', '°C')}${stat(r.humidity, '湿度', 'water-outline', '%')}</section>`
      })
      .join('')
    return `<div class="sensors">${readings}</div>
      <div class="split">${this.config.groups.map((g) => this.section(g)).join('')}</div>`
  }
  camera() {
    const live = this.config.groups.find((g) =>
      g.items.some((item) => item.type === 'picture-entity' || item.type === 'picture-glance'))
    const groups = this.config.groups.filter((g) => g !== live)
    const top = live
      ? '<div class="split kitchen-top">' + this.section(live) + this.refrigerator() + '</div>'
      : this.refrigerator()
    return top + '<div class="split camera">' + groups.map((g) => this.section(g)).join('') + '</div>'
  }
}
if (!customElements.get('feng-panel')) customElements.define('feng-panel', FengPanel)
