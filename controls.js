// 只为页面上明确放置的设备生成指令。每次操作前重新看 HA 上报的状态和选项。
import { number, unavailable } from './metrics.js'

export const modeNames = {
  off: '关机',
  cool: '制冷',
  heat: '制热',
  dry: '除湿',
  fan_only: '送风',
  auto: '自动',
  heat_cool: '冷暖自动',
  Low: '低',
  Middle: '中',
  High: '高',
  'Fixed Point Cruise': '定点巡航',
  'Panoramic Cruise': '全景巡航',
  OFF: '关闭',
}

export function optionLabel(value) {
  if (Object.hasOwn(modeNames, value)) return modeNames[value]
  // 该冰箱同时提供两套档位文案，界面只显示摄氏值，提交保留完整原值。
  return String(value).replace(/^([+-]?\d+(?:\.\d+)?)℃(.*?)或.*℉$/, '$1°C$2')
}

export function optionsFor(s, field) {
  const a = s?.attributes
  if (field === 'temperature') return temperatures(s)
  const options = field === 'fan' ? a?.fan_modes : field === 'mode' ? a?.hvac_modes : a?.options
  return Array.isArray(options) ? options : []
}

export function valueFor(s, field) {
  if (field === 'temperature') return number(s?.attributes.temperature)
  return field === 'fan' ? s?.attributes.fan_mode : s?.state
}

export function stepTarget(s, direction, pending) {
  if (!['heat', 'cool', 'heat_cool'].includes(s?.state)) return null
  const a = s.attributes
  const v = number(pending ?? a.temperature),
    step = number(a.target_temp_step)
  const min = number(a.min_temp),
    max = number(a.max_temp)
  if (v == null || step == null || step <= 0 || min == null || max == null) return null
  const next = Number((v + direction * step).toFixed(2))
  return next < min || next > max ? null : next
}

// 显示状态来自传感器。按钮的状态只是上次按下时间，首次使用前可能是 unknown。
function readyButton(button) {
  return button?.entity_id?.startsWith('button.') && button.state !== 'unavailable'
}

export function displayState(sensor, button, wakeButton) {
  const valid = sensor?.entity_id?.startsWith('sensor.') && ['on', 'off'].includes(sensor.state)
  const { screens, lit } = sensor?.attributes || {}
  const total = Number.isInteger(screens) && screens > 0 ? screens : 0
  const count = total ? total + ' 块屏幕' : '显示器'
  if (!valid) return { mode: 'offline', detail: '桌面连接不可用', label: '离线' }
  if (sensor.state === 'off') {
    if (readyButton(wakeButton) && wakeButton.entity_id !== button?.entity_id)
      return { mode: 'off', detail: count + '已熄灭', label: '唤醒', action: 'wake' }
    return { mode: 'off', detail: count + ' · 键鼠唤醒', label: '已熄屏' }
  }
  if (!readyButton(button)) return { mode: 'on', detail: '屏幕亮着 · 控制不可用', label: '不可用' }
  const active =
    total && Number.isInteger(lit) && lit > 0 && lit < total
      ? lit + ' / ' + total + ' 块屏幕亮着'
      : count + '亮着'
  return { mode: 'on', detail: active, label: '熄屏', action: 'blank' }
}

export function command(s, field, value) {
  if (field === 'blank' || field === 'wake') {
    // 使用用户点下时的明确动作，状态已经改变时不反向操作。
    const source = field === 'wake' ? 'off' : 'on'
    const target = field === 'wake' ? 'on' : 'off'
    if (!s?.entity_id?.startsWith('sensor.') || s.state !== source || !readyButton(value)) return null
    return {
      domain: 'button',
      service: 'press',
      data: { entity_id: value.entity_id },
      matches: (current) => current?.entity_id === s.entity_id && current.state === target,
    }
  }
  if (unavailable(s?.state)) return null
  const entity_id = s.entity_id
  const domain = entity_id.split('.')[0]
  const call = (service, data, matches) => ({ domain, service, data: { entity_id, ...data }, matches })
  if (field === 'power') {
    if (!['automation', 'switch', 'light', 'climate'].includes(domain)) return null
    if (domain !== 'climate' && !['on', 'off'].includes(s.state)) return null
    const enable = s.state === 'off'
    return call(enable ? 'turn_on' : 'turn_off', {}, (current) =>
      enable
        ? domain === 'climate'
          ? optionsFor(current, 'mode').includes(current.state) && current.state !== 'off'
          : current.state === 'on'
        : current.state === 'off',
    )
  }
  if (domain === 'climate' && ['warmer', 'cooler', 'temperature'].includes(field)) {
    const temperature = field === 'temperature' ? value : stepTarget(s, field === 'warmer' ? 1 : -1)
    if (temperature == null || temperature === valueFor(s, 'temperature')) return null
    if (field === 'temperature' && !temperatures(s).includes(temperature)) return null
    return call(
      'set_temperature',
      { temperature },
      (current) => number(current.attributes.temperature) === temperature,
    )
  }
  if (value === valueFor(s, field) || !optionsFor(s, field).includes(value)) return null
  const equals = (current) => valueFor(current, field) === value
  if (domain === 'climate' && field === 'mode')
    return call('set_hvac_mode', { hvac_mode: value }, equals)
  if (domain === 'climate' && field === 'fan' && s.state !== 'off')
    return call('set_fan_mode', { fan_mode: value }, equals)
  if (domain === 'select' && field === 'option') return call('select_option', { option: value }, equals)
  return null
}

// 可选温度以设备报告的范围及步进为准。未上报可靠边界时不给出可选值。
export function temperatures(s) {
  const a = s?.attributes
  if (!s?.entity_id?.startsWith('climate.') || !['heat', 'cool', 'heat_cool'].includes(s.state))
    return []
  const min = number(a.min_temp), max = number(a.max_temp), step = number(a.target_temp_step)
  if (min == null || max == null || !step || step < 0 || max <= min || number(a.temperature) == null)
    return []
  const count = Math.floor((max - min) / step + 1e-6) + 1
  return count <= 200 ? Array.from({ length: count }, (_, i) => +(min + i * step).toFixed(2)) : []
}

export function litLamps(cards, lampIds, meters, states) {
  const seen = new Set()
  return cards.filter(({ entity, guard }) => {
    if (!lampIds.has(entity) || guard || meters[entity] || seen.has(entity)) return false
    const s = states[entity]
    if (s?.entity_id !== entity || s.state !== 'on' || !/^(light|switch)\./.test(entity))
      return false
    seen.add(entity)
    return true
  })
}
