// 表格的语义由指标绑定，实体的名称与值由 HA 提供。
export const unavailable = (s) => s == null || ['unavailable', 'unknown', 'none', ''].includes(s)
export function number(s) {
  return unavailable(s) || !Number.isFinite(Number(s)) ? null : Number(s)
}
export const clamp = (n) => Math.max(0, Math.min(100, n))
const decimal = (n, d = 1) => Number(n.toFixed(d)).toString()
export function duration(h) {
  const minutes = Math.round(h * 60),
    days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  return days ? `${days} 天 ${hours} 小时` : (hours ? hours + ' 小时 ' : '') + (minutes % 60) + ' 分'
}
export function amount(bytes) {
  const i = bytes >= 2 ** 30 ? 3 : bytes >= 2 ** 20 ? 2 : bytes >= 1024 ? 1 : 0
  return [decimal(bytes / 1024 ** i, 2), ['B', 'KiB', 'MiB', 'GiB'][i]]
}
export function speed(mbps) {
  return mbps > 0 && mbps < 1 ? [decimal(mbps * 1000, 1), 'Kbit/s'] : [decimal(mbps, 2), 'Mbit/s']
}
export const display = {
  cpu: ['chip', 'CPU 温度'],
  ram: ['memory', '手机内存'],
  disk: ['harddisk', '可用存储'],
  wifi: ['wifi', 'Wi-Fi 信号'],
  load: ['pulse', '1 分钟负载'],
  uptime: ['clock-outline', '运行时长'],
  containers: ['docker', '运行容器'],
  control: ['shield-check-outline', '电量管理'],
  battery: ['battery-medium', '电池电量'],
  temp: ['thermometer', '电池温度'],
  online: ['power-plug-outline', '外部电源'],
  current: ['current-dc', '电池净电流'],
  voltage: ['flash-outline', '电池电压'],
  usb: ['usb', 'USB 输入'],
  limit: ['speedometer', '输入限流'],
  down: ['arrow-down', '下载'],
  upload: ['arrow-up', '上传'],
  router_temp: ['thermometer', '芯片温度'],
  router_ram: ['memory', '路由内存'],
  router_load: ['pulse', '1 分钟负载'],
  router_up: ['clock-outline', '运行时长'],
  leases: ['devices', 'DHCP 租约'],
  v6: ['ip-network-outline', '公网 IPv6 地址'],
  daily_rx: ['download-outline', '今日下载'],
  daily_tx: ['upload-outline', '今日上传'],
  gateway_ms: ['router-wireless', '网关延迟'],
  internet_ms: ['earth', '外网延迟'],
  backup_last_successful_automatic_backup: ['backup-restore', '最近成功'],
  backup_next_scheduled_automatic_backup: ['calendar-clock', '下次计划'],
  backup_last_successful_automatic_backup_size: ['database-outline', '备份大小'],
  backup_backup_manager_state: ['shield-check-outline', '备份服务'],
}
export const keyOf = (id, prefix = 'sensor.host_') =>
  id?.startsWith(prefix) ? id.slice(prefix.length) : id?.replace(/^sensor\./, '')
export function metric(hass, id, prefix) {
  const s = hass.states[id],
    key = keyOf(id, prefix)
  if (unavailable(s?.state)) return [s?.state === 'unavailable' ? '离线' : '暂无数据', '']
  const n = number(s.state),
    unit = s.attributes.unit_of_measurement || ''
  if (n === null) {
    if (s.attributes.device_class === 'timestamp' && Number.isFinite(Date.parse(s.state))) {
      return [
        new Intl.DateTimeFormat('zh-CN', {
          timeZone: hass.config?.time_zone,
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        }).format(new Date(s.state)),
        '',
      ]
    }
    if (key === 'backup_backup_manager_state' && s.state === 'idle') return ['空闲', '']
    return [hass.formatEntityState(s), '']
  }
  switch (key) {
    case 'uptime':
    case 'router_up':
      return [duration(n), '']
    case 'daily_rx':
    case 'daily_tx':
      return amount(n)
    case 'down':
    case 'upload':
      return speed(n)
    case 'control':
    case 'online':
      return [n ? '正常' : '断开', '']
    case 'current':
      return [(n > 0 ? '+' : '') + decimal(n), 'mA']
    case 'wifi':
      return [decimal(n, 0), 'dBm']
    case 'leases':
    case 'containers':
    case 'v6':
      return [decimal(n, 0), '个']
    case 'voltage':
      return [decimal(n, 3), 'V']
    case 'load':
    case 'router_load':
      return [decimal(n, 2), '']
    default:
      return [decimal(n), unit]
  }
}

// 同一时间轴和纵轴绘制上下行。采集缺失时留白，不把断线画成零流量。
export function trend(series, end) {
  const start = end - 3600
  const values = series.map((rows) =>
    rows.map(({ lu, s }) => [lu, number(s)]).filter(([t]) => Number.isFinite(t) && t <= end),
  )
  let peak = 0,
    points = 0
  for (const rows of values)
    for (const [, v] of rows)
      if (v != null) {
        peak = Math.max(peak, v)
        points++
      }
  if (points < 2) return null
  return values.map((rows) => {
    let prev = null,
      d = ''
    for (const [t, v] of rows) {
      if (v == null) {
        prev = null
        continue
      }
      const x = Math.max(0, ((t - start) / 3600) * 300).toFixed(1)
      const y = (49 - (45 * v) / (peak || 1)).toFixed(1)
      d += (prev === null || t - prev > 210 ? 'M' : 'L') + x + ' ' + y
      prev = t
    }
    return d
  })
}

// 过期读数和服务离线要单独说明，不能把未知玩家数显示为零。
export function gameStatus(timestamp, status, now = Date.now() / 1000) {
  const sample = number(timestamp)
  if (sample == null || now < sample - 5 || now - sample >= 120) return '数据过期'
  if (status === 'online') return '在线'
  if (status === 'idle') return '空闲'
  return status === 'offline' ? '离线' : '暂无数据'
}

export function gameMetric(key, value, attrs = {}) {
  const n = number(value)
  if (n == null || n < 0) return '—'
  switch (key) {
    case 'players':
      return number(attrs.slots) > 0 ? n + ' / ' + attrs.slots : String(n)
    case 'mem':
    case 'heap':
      return decimal(n / 1024, 2) + ' GiB'
    case 'cpu':
      return decimal(n) + '%'
    case 'uptime':
      return n < 60 ? Math.floor(n) + ' 秒' : duration(n / 3600)
    case 'ping':
    case 'mspt':
      return decimal(n, 2) + ' ms'
    default:
      return String(decimal(n, 2))
  }
}

// 设备采集、宽带、代理分别有自己的时间戳。旧读数只用于历史，不用于在线判断。
export function freshSample(timestamp, now = Date.now() / 1000) {
  const t = number(timestamp)
  return t != null && now >= t - 5 && now - t < 180
}

export function flowReading(row, now = Date.now() / 1000) {
  const rx = number(row?.rx), tx = number(row?.tx)
  if (rx == null || tx == null || rx < 0 || tx < 0) return { note: '等待采集' }
  if (!freshSample(row.last, now)) return { note: '采集已过期' }
  const note = [row.since && '自 ' + row.since, row.gap && '部分时段缺数'].filter(Boolean).join(' · ')
  return { rx, tx, total: rx + tx, note }
}

export function flowHistory(series) {
  const sum = (a, b) => [a, b].every((s) => Number.isFinite(s) && s >= 0) ? a + b : null
  if (!Array.isArray(series)) return []
  return series.filter(Array.isArray).map(([label, rx, tx, down, up]) => ({
    label, wan: sum(rx, tx), proxy: sum(down, up),
  })).reverse()
}
