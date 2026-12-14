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
  const options = field === 'fan' ? a?.fan_modes : field === 'mode' ? a?.hvac_modes : a?.options
  return Array.isArray(options) ? options : []
}

export function valueFor(s, field) {
  return field === 'fan' ? s?.attributes.fan_mode : s?.state
}

export function stepTarget(s, direction) {
  if (!['heat', 'cool', 'heat_cool'].includes(s?.state)) return null
  const a = s.attributes
  const v = number(a.temperature),
    step = number(a.target_temp_step)
  const min = number(a.min_temp),
    max = number(a.max_temp)
  if (v == null || step == null || step <= 0 || min == null || max == null) return null
  const next = Number((v + direction * step).toFixed(2))
  return next < min || next > max ? null : next
}

export function command(s, field, value) {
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
  if (domain === 'climate' && (field === 'warmer' || field === 'cooler')) {
    const temperature = stepTarget(s, field === 'warmer' ? 1 : -1)
    if (temperature == null) return null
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
