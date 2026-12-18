import { demoCodex } from './codex.js'
import { demoHermes } from './hermes.js'
import * as mdi from '../node_modules/@mdi/js/mdi.js'
import '../feng.js'
import { views, states } from './data.js'

customElements.define(
  'ha-icon',
  class extends HTMLElement {
    static observedAttributes = ['icon']
    attributeChangedCallback(_, oldIcon, newIcon) {
      if (newIcon === oldIcon || !newIcon) return
      const name = newIcon
        .replace('mdi:', 'mdi-')
        .replace(/-(.)/g, (_, c) => c.toUpperCase())
      const d = mdi[name] || mdi.mdiInformationOutline
      this.innerHTML = `<svg aria-hidden="true" width="100%" style="width:var(--mdc-icon-size);height:var(--mdc-icon-size);fill:currentColor" viewBox="0 0 24 24"><path d="${d}"/></svg>`
    }
  },
)
const panel = document.querySelector('feng-panel')
const tabs = document.querySelector('#tabs')
const pages = {
  overview: '总览',
  rooms: '房间',
  lights: '灯光',
  camera: '厨房',
  environment: '环境',
  batteries: '电池',
  ops: '运维',
  codex: 'Codex',
  automations: '自动化',
}
for (const [path, name] of Object.entries(pages)) {
  const link = document.createElement('a')
  link.href = '?page=' + path
  link.textContent = name
  link.onclick = (e) => {
    e.preventDefault()
    go(path)
  }
  tabs.append(link)
}
const show = () => {
  const page = new URLSearchParams(location.search).get('page')
  const view = Object.hasOwn(views, page) ? views[page] : views.overview
  for (const a of tabs.querySelectorAll('a')) {
    if (a.textContent === pages[view.path]) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  panel.hass = { ...panel.hass, user: { is_admin: ['automations', 'ops', 'codex'].includes(view.path) } }
  panel.setConfig({ ...view, preview: true })
  window.scrollTo(0, 0)
}
function go(href) {
  if (href.startsWith('/')) return panel.notice('此入口需要 Home Assistant')
  const [page, params] = href.split('?')
  history.pushState(null, '', '?page=' + page + (params ? '&' + params : ''))
  show()
}
window.addEventListener('popstate', show)
panel.addEventListener('preview-go', (e) => {
  e.preventDefault()
  go(e.detail)
})
panel.addEventListener('hass-more-info', (e) => {
  const s = panel.hass.states[e.detail.entityId]
  panel.notice('模拟读数 · ' + (s ? panel.hass.formatEntityState(s) : '暂无数据'))
})
// 演示页仅在内存中模拟服务回报，图表不代表真实历史。
window.loadCardHelpers = async () => ({
  createCardElement(spec) {
    if (spec.type === 'button') {
      const button = document.createElement('button')
      button.textContent = spec.name
      button.style = 'padding:12px;width:100%;background:white;color:#223458;text-align:center'
      button.onclick = () => panel.notice('家庭助手需要 Home Assistant')
      return button
    }
    const canvas = document.createElement('canvas')
    canvas.width = 700
    canvas.height = 190
    canvas.style = 'display:block;width:100%'
    const ctx = canvas.getContext('2d')
    for (const [i, id] of spec.entities.entries()) {
      ctx.strokeStyle = ['#618dcc', '#bb83cb', '#c8874d', '#7f92ac', '#9f86db', '#dd7d71'][i % 6]
      ctx.lineWidth = 3
      ctx.beginPath()
      for (let x = 0; x < 700; x++)
        ctx.lineTo(x, 32 + 20 * i + 12 * Math.sin(x / 60 + i) + 7 * Math.cos(x / 26 + i * 2))
      ctx.stroke()
    }
    return canvas
  },
})
const services = [
  ['hub', 'Home Assistant', 'home', 'home:stable', 1.3, 580, 67500],
  ['sandbox', '方块世界', 'game', 'game:stable', 8.2, 1654, 3650],
  ['video', '摄像头转流', 'camera', 'bridge:2', 0, 42, 9200],
].map(([name, title, kind, image, cpu, memory, uptime]) => ({
  name, title, kind, image, cpu, memory: memory * 1048576, uptime,
  restarts: 0, revision: '1', state: 'running', actions: kind === 'home' ? [] : ['restart','stop'],
  memory_limit: kind === 'game' ? 4294967296 : null, cores: kind === 'game' ? 3 : null,
}))
panel.hass = {
  config: { components: ['feng_containers'] },
  states,
  user: { is_admin: false },
  themes: { darkMode: matchMedia('(prefers-color-scheme: dark)').matches },
  formatEntityState(s) {
    const binary = s.attributes.device_class === 'door'
    return (
      { on: binary ? '已打开' : '开启', off: binary ? '已关闭' : '关闭' }[s.state] ||
      s.state + (s.attributes.unit_of_measurement || '')
    )
  },
  async callService(domain, service, data) {
    await new Promise((resolve) => setTimeout(resolve, 300))
    if (domain === 'button' && service === 'press') {
      const { sensor, button, wake_button } = views.overview.display
      if (![button, wake_button].includes(data.entity_id)) throw Error('未配置该按钮')
      const wake = data.entity_id === wake_button
      const old = panel.hass.states
      panel.hass = {
        ...panel.hass,
        states: {
          ...old,
          [data.entity_id]: { ...old[data.entity_id], state: new Date().toISOString() },
          [sensor]: {
            ...old[sensor],
            state: wake ? 'on' : 'off',
            attributes: { ...old[sensor].attributes, lit: wake ? old[sensor].attributes.screens : 0 },
          },
        },
      }
      return
    }
    const id = data.entity_id,
      s = panel.hass.states[id],
      attributes = { ...s.attributes }
    const state =
      service === 'turn_off'
        ? 'off'
        : service === 'turn_on'
          ? domain === 'climate'
            ? 'cool'
            : 'on'
          : data.hvac_mode || data.option || s.state
    if (data.temperature != null) attributes.temperature = data.temperature
    if (data.fan_mode) attributes.fan_mode = data.fan_mode
    panel.hass = { ...panel.hass, states: { ...panel.hass.states, [id]: { ...s, state, attributes } } }
  },
  async callWS({ entity_ids, type, name, revision, operation, request, event_type, event_data }) {
    if (type === 'feng_containers/codex') return demoCodex()
    if (type === 'fire_event') {
      if (event_type !== 'feng_codex_continue' || event_data?.id !== demoCodex().alerts[0].id)
        throw Error('未知的模拟操作')
      // 演示仅模拟提交回执，不连接 HA。
      await new Promise((resolve) => setTimeout(resolve, 300))
      return
    }
    if (type === 'feng_containers/hermes') return demoHermes(request)
    if (type === 'feng_containers/list') return { items: structuredClone(services) }
    if (type === 'feng_containers/control') {
      const item = services.find((row) => row.name === name)
      if (!item?.actions.includes(operation) || item.revision !== revision) return { error: 'changed' }
      const stopped = operation === 'stop'
      item.revision = String(Number(revision) + 1)
      item.state = stopped ? 'exited' : 'running'
      item.actions = stopped ? ['start'] : ['restart', 'stop']
      item.uptime = stopped ? null : 0
      item.cpu = stopped ? null : 1.2
      item.memory = stopped ? null : 512 * 1048576
      const id = 'sensor.host_containers'
      const count = services.filter((row) => row.state === 'running').length
      panel.hass = { ...panel.hass, states: { ...panel.hass.states, [id]: { ...states[id], state: String(count) } } }
      return { ok: true }
    }
    return Object.fromEntries(
      entity_ids.map((id, i) => [
        id,
        Array.from({ length: 60 }, (_, j) => ({
          lu: Date.now() / 1000 - 60 * (59 - j),
          s: String((Math.sin(j * 0.6 + i) ** 2 + 0.2 + (j % 7 === 1 ? 1 : 0)) * (i ? 2 : 8)),
        })),
      ]),
    )
  },
}
show()
