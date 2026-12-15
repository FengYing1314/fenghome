import { optionLabel, optionsFor, valueFor } from './controls.js'

const modeIcons = {
  cool: 'snowflake',
  heat: 'white-balance-sunny',
  dry: 'water-percent',
  fan_only: 'fan',
  auto: 'autorenew',
  heat_cool: 'sun-snowflake',
}

// 弹出层放入浏览器顶层，避免被房间卡片的圆角或 HA 的滚动容器截断。
export function openPicker(trigger, state, choose) {
  const { field, label } = trigger.dataset
  const values = optionsFor(state, field).filter((v) => field !== 'mode' || v !== 'off')
  if (!values.length) return
  const selected = valueFor(state, field)
  const room = trigger.closest('[data-room]')?.getAttribute('aria-label')
  const title = room && !label.startsWith(room) ? room + label : label
  const popup = document.createElement('dialog')
  popup.className = 'picker-dialog'
  popup.setAttribute('aria-label', title)
  const add = (parent, tag, className, text) => {
    const el = document.createElement(tag)
    el.className = className
    if (text) el.textContent = text
    parent.append(el)
    return el
  }
  const head = add(popup, 'div', 'picker-head row')
  add(head, 'b', '', title)
  const close = add(head, 'button', 'dismiss')
  close.setAttribute('aria-label', '关闭选择面板')
  add(close, 'ha-icon', '').setAttribute('icon', 'mdi:close')
  if (field === 'mode' && state.state === 'off')
    add(popup, 'small', 'picker-hint', '选择模式后将启动空调')
  const list = add(popup, 'div', 'picker-list')
  if (field === 'temperature') list.classList.add('temperatures')
  const buttons = values.map((v, i) => {
    const button = add(list, 'button', 'pick')
    const active = v === selected
    button.setAttribute('aria-pressed', String(active))
    button.dataset.option = i
    if (field === 'mode' || field === 'fan') {
      const glyph = field === 'fan' ? 'fan' : modeIcons[v] || 'air-conditioner'
      add(button, 'ha-icon', 'mode-icon').setAttribute('icon', 'mdi:' + glyph)
      if (field === 'mode') button.dataset.mode = v
    }
    add(button, 'span', '', field === 'temperature' ? v + '°' : optionLabel(v))
    if (active) add(button, 'ha-icon', 'tick').setAttribute('icon', 'mdi:check')
    return button
  })
  const initial = Math.max(0, values.indexOf(selected))
  const focusTarget = values.includes(selected) ? buttons[initial] : close
  focusTarget.autofocus = true
  popup.addEventListener('keydown', (e) => {
    const current = buttons.indexOf(e.target)
    const last = buttons.length - 1
    if (current < 0 && e.target !== close) return
    const columns = field === 'temperature' ? 4 : 1
    const index = {
      ArrowDown: current < 0 ? 0 : current === last ? 0 : Math.min(last, current + columns),
      ArrowUp: current <= 0 ? last : Math.max(0, current - columns),
      ArrowRight: columns === 1 ? undefined : Math.min(last, current + 1),
      ArrowLeft: columns === 1 ? undefined : Math.max(0, current - 1),
      Home: 0,
      End: last,
    }[e.key]
    if (typeof index !== 'number') return
    e.preventDefault()
    buttons[index].focus()
  })
  popup.addEventListener('click', (e) => {
    e.stopPropagation()
    const item = e.target.closest('button')
    if (e.target === popup || item === close) return popup.close()
    if (!item || !list.contains(item)) return
    const next = values[Number(item.dataset.option)]
    popup.close()
    if (next !== selected && trigger.isConnected) choose(next)
  })
  const place = () => {
    if (!popup.open) return
    const rect = trigger.getBoundingClientRect()
    const width = document.documentElement.clientWidth,
      height = window.innerHeight
    if (width <= 650) {
      popup.style.cssText = ''
      return
    }
    const gap = 8,
      pad = 12
    const below = height - rect.bottom - gap - pad
    const above = rect.top - gap - pad
    const down = below >= Math.min(popup.scrollHeight + 2, 400) || below >= above
    popup.style.maxHeight = Math.max(160, Math.min(430, down ? below : above)) + 'px'
    const box = popup.getBoundingClientRect()
    const x = Math.max(pad, Math.min(width - box.width - pad, rect.right - box.width))
    const y = down ? rect.bottom + gap : rect.top - box.height - gap
    popup.style.left = x + 'px'
    popup.style.top = Math.max(pad, Math.min(y, height - box.height - pad)) + 'px'
  }
  trigger.setAttribute('aria-expanded', 'true')
  const main = trigger.getRootNode().querySelector('main')
  main.append(popup)
  // HA 展开侧栏时只改变面板宽度，窗口没有触发 resize。
  const layout = new ResizeObserver(place)
  layout.observe(main)
  popup.addEventListener(
    'close',
    () => {
      layout.disconnect()
      window.removeEventListener('resize', place)
      trigger.setAttribute('aria-expanded', 'false')
      popup.remove()
    },
    { once: true },
  )
  popup.showModal()
  place()
  list.scrollTop =
    buttons[initial].offsetTop - (list.clientHeight - buttons[initial].offsetHeight) / 2
  window.addEventListener('resize', place)
}

// 设备确认沿用主题，默认焦点在取消。Esc、点遮罩和换页都不能发指令。
export function confirmDevice(trigger, title, detail, accept) {
  const popup = document.createElement('dialog')
  popup.className = 'confirm-device'
  popup.setAttribute('aria-labelledby', 'confirm-title')
  popup.setAttribute('aria-describedby', 'confirm-detail')
  popup.innerHTML = `<div><h2 id="confirm-title"></h2><p id="confirm-detail"></p>
    <form method="dialog"><button autofocus value="cancel">取消</button><button value="accept"></button></form></div>`
  popup.querySelector('h2').textContent = title
  popup.querySelector('p').textContent = detail
  popup.querySelector('[value=accept]').textContent = accept
  const result = new Promise((resolve) =>
    popup.addEventListener(
      'close',
      () => {
        popup.remove()
        resolve(popup.returnValue === 'accept' && trigger.isConnected)
      },
      { once: true },
    ),
  )
  trigger.getRootNode().querySelector('main').append(popup)
  popup.showModal()
  return result
}
