// 全部数据在浏览器内合成。这里的实体仅用于演示，无需家庭服务或账号。
import { display } from '../metrics.js'
export const states = {}
function add(entity, state, attrs = {}) {
  states[entity] = { entity_id: entity, state: String(state), attributes: attrs }
  return entity
}
function tile(name, id, state, icon, attrs = {}, guard = '') {
  return { type: 'tile', name, entity: add(id, state, { friendly_name: name, ...attrs }), icon, guard }
}
function lamp(name, id, on = false) {
  return tile(name, 'switch.' + id, on ? 'on' : 'off', 'ceiling-light-outline')
}
function ac(id, mode, temp) {
  return tile('空调', 'climate.' + id, mode, 'air-conditioner', {
    hvac_modes: ['cool', 'heat', 'dry', 'fan_only', 'off'],
    fan_modes: ['自动', '低风', '中风', '高风'],
    fan_mode: '自动',
    current_temperature: 23,
    temperature: temp,
    target_temp_step: 0.5,
    min_temp: 16,
    max_temp: 30,
  })
}
add('input_boolean.codex_auto_resume', 'on')
const door = tile('入户门', 'binary_sensor.entry', 'off', 'door', { device_class: 'door' })
const motion = tile(
  '最近移动',
  'event.motion',
  new Date(Date.now() - 450000).toISOString(),
  'motion-sensor',
)
const cameraPower = tile('摄像机电源', 'switch.camera', 'on', 'cctv', {}, 'camera')
const socket = tile('插座', 'switch.desk', 'on', 'power-socket-au', {}, 'socket')
const roomData = [
  [
    '客厅',
    22.6,
    50,
    [ac('living', 'heat', 23), lamp('主灯', 'main', true), lamp('氛围灯', 'mood'), door],
  ],
  [
    '次卧',
    21.8,
    54,
    [
      ac('guest', 'off', 25),
      lamp('主灯', 'guest'),
      lamp('台灯', 'reading', true),
      tile('窗户', 'binary_sensor.window', 'on', 'window-open'),
      socket,
    ],
  ],
  ['厨房', 23.4, 60, [cameraPower]],
  ['主卧', 22.2, 48, [ac('bedroom', 'off', 24)]],
  ['餐厅', 22.9, 50, [lamp('吊灯', 'dining')]],
  [
    '洗手间',
    21.4,
    63,
    [tile('光照', 'sensor.lux', 55, 'brightness-6', { unit_of_measurement: 'lx' }), motion],
  ],
]
const rooms = roomData.map(([title, t, h, controls], index) => ({
  title,
  index,
  controls,
  temp: add('sensor.demo_temp_' + index, t, { unit_of_measurement: '°C' }),
  humidity: add('sensor.demo_rh_' + index, h, { unit_of_measurement: '%' }),
  lamps: controls.filter((c) => c.icon === 'ceiling-light-outline').map((c) => c.entity),
}))
const lights = rooms.flatMap((r) =>
  r.controls.filter((c) => r.lamps.includes(c.entity)).map((c) => ({ ...c, name: r.title + c.name })),
)
const lampIds = lights.map((c) => c.entity)
const climate = rooms.flatMap((r) =>
  r.controls
    .filter((c) => c.entity.startsWith('climate.'))
    .map((c) => ({ ...c, name: r.title + c.name })),
)
const batteries = [
  ...rooms.map((r) => r.title + '温湿度计'),
  '客厅门磁',
  '次卧门磁',
  '洗手间人体传感器',
].map((name, i) => ({
  name,
  entity: add('sensor.battery_' + i, [82, 94, 72, 65, 53, 92, 36, 16, 76][i], {
    unit_of_measurement: '%',
  }),
}))
const fridge = {
  room: 2,
  zones: [
    ['冷藏', 4],
    ['变温', 0],
    ['冷冻', -18],
  ].map(([name, t], i) => ({
    name,
    temperature: add('sensor.zone_' + i, t, { unit_of_measurement: '°C' }),
    target:
      i === 1
        ? add('select.zone_target', '0℃', { options: ['-6℃', '-3℃', '0℃', '2℃', '5℃', 'OFF'] })
        : add('sensor.target_' + i, t + '℃'),
  })),
  modes: [
    tile('智能', 'switch.smart', 'on'),
    tile('珍品', 'switch.preserve', 'off'),
    tile('速冻', 'binary_sensor.freeze', 'off'),
  ],
}
const sample = {
  cpu: 40,
  ram: 34,
  disk: 64,
  load: 0.3,
  wifi: -42,
  uptime: 53,
  containers: 3,
  control: 1,
  battery: 70,
  temp: 24,
  voltage: 3.9,
  online: 1,
  current: 80,
  usb: 370,
  limit: 500,
  down: 8.5,
  upload: 1.2,
  router_temp: 44,
  router_ram: 43,
  router_load: 0.4,
  router_up: 121,
  leases: 12,
  v6: 1,
  daily_rx: 3120000000,
  daily_tx: 328000000,
  gateway_ms: 1.8,
  internet_ms: 26,
  backup_last_successful_automatic_backup: '今天 04:00',
  backup_next_scheduled_automatic_backup: '明天 04:00',
  backup_backup_manager_state: 'idle',
  backup_last_successful_automatic_backup_size: 28,
}
const units = {
  cpu: '°C',
  temp: '°C',
  router_temp: '°C',
  ram: '%',
  router_ram: '%',
  battery: '%',
  disk: 'GiB',
  limit: 'mA',
  usb: 'mA',
  internet_ms: 'ms',
  gateway_ms: 'ms',
  backup_last_successful_automatic_backup_size: 'MiB',
}
const ops = Object.entries(sample).map(([key, value]) => ({
  primary: display[key][1],
  icon: display[key][0],
  entity: add('sensor.host_' + key, value, { unit_of_measurement: units[key] || '' }),
}))
add('sensor.host_telemetry', Date.now() / 1000)
const graph = (title, icon, entities) => ({
  title,
  icon,
  items: [{ type: 'history-graph', entities, hours_to_show: 24 }],
})
const game = {
  telemetry: Math.floor(Date.now() / 1000), status: 'online', players: 3, tps: 19.96,
  mspt: 12.73, mem: 1600, heap: 960, cpu: 21.5, uptime: 19440, ping: 6.2,
}
for (const [key, value] of Object.entries(game)) {
  add('sensor.demo_mc_' + key, value, key === 'telemetry' ? { slots: 8, version: 'Paper 26.3' } : {})
}
const sampled = Math.floor(Date.now() / 1000)
const feed = {
  ap: {
    online: true, temp: 42.5, ping: 1.3, ram: 35, uptime: 113, load: 0.07,
    wifi24: { channel: 11, width: 20, count: 7, busy: 16, signal: -52, weakest: -67, noise: -93, power: 18 },
    wifi5: { channel: 44, width: 80, count: 4, busy: 6.4, signal: -47.2, weakest: -56, noise: -90, power: 20 },
  },
  pc: {
    online: true, cpu: 28, gpu: 41, temperature: 46, gpu_temp: 52, ram: 68.3, disk: 306.2,
    uptime: 5.7, load: 0.3, vram: 3.6, vram_size: 12, gpu_name: '演示显卡', ssd: 38,
    link: 2500, ram_size: 32, down: 18.6, up: 2.1,
    screens: ['DP-1', 'DP-2', 'HDMI-1'].map((port) => ({ port, width: 2560, height: 1440, hz: 120 })),
  },
}
for (const [key, n] of [['day', 8], ['week', 4], ['month', 18]]) {
  const series = Array.from({ length: n }, (_, i) => {
    const label = key === 'day' ? '0' + i + ' 时' : '04/' + String(19 - n + i).padStart(2, '0')
    const bytes = (i % 5 + 1) * (key === 'day' ? 2 ** 28 : 2 ** 31)
    return [label, bytes, bytes / 8, i || key !== 'month' ? bytes / 4 : null, i || key !== 'month' ? bytes / 32 : null]
  })
  feed[key] = { series }
  for (const [src, start] of [['wan', 1], ['proxy', 3]]) {
    const sum = (i) => series.reduce((total, row) => total + (row[i] ?? 0), 0)
    const since = key === 'month' && src === 'proxy' ? '04/02 00:00' : ''
    feed[key][src] = { rx: sum(start), tx: sum(start + 1), since, last: sampled }
    for (const dir of ['rx', 'tx'])
      add(`sensor.demo_${key}_${src}_${dir}`, feed[key][src][dir], { unit_of_measurement: 'B' })
  }
}
for (const [key, items] of Object.entries({ pc: feed.pc, ap: feed.ap, ap_24: feed.ap.wifi24, ap_5: feed.ap.wifi5 }))
  for (const [field, value] of Object.entries(items))
    if (typeof value === 'number') add('sensor.demo_' + key + '_' + field, value)
add('sensor.demo_ops', sampled, feed)
const displayControls = {
  sensor: add('sensor.desk_displays', 'on', { screens: 3, lit: 3 }),
  button: add('button.desk_blank', 'unknown'),
  wake_button: add('button.desk_wake', 'unknown'),
}
export const views = {
  codex: {},
  automations: {
    groups: [
      { title: '灯光联动', prefix: '照明 ·' },
      { title: '日常提醒', prefix: '提醒 ·' },
      { title: '系统运维', prefix: '系统 ·' },
    ],
  },
  overview: {
    display: displayControls,
    rooms,
    lights,
    batteries,
    climate,
    fridge,
    activity: [door, motion],
    system: ops.filter((c) => ['芯片温度', '电池电量', '手机内存'].includes(c.primary)),
    backup: 'sensor.host_backup_last_successful_automatic_backup',
    weather: add('weather.demo', '多云', { temperature: 21 }),
    camera: add('camera.demo', '空闲'),
  },
  rooms: {
    rooms,
    fridge,
    powerMeters: { [socket.entity]: add('sensor.desk_power', 68, { unit_of_measurement: 'W' }) },
  },
  lights: {
    display: displayControls,
    groups: [
      {
        items: [
          ...lights,
          tile('走廊感应', 'binary_sensor.presence', 'off', 'motion-sensor'),
          tile('夜灯定时', 'automation.timer', 'on', 'timer-outline'),
        ],
      },
    ],
  },
  camera: {
    fridge,
    groups: [
      {
        title: '摄像机',
        icon: 'cctv',
        items: [
          cameraPower,
          tile('夜视模式', 'select.vision', '自动', 'weather-night', { options: ['开', '关', '自动'] }),
          tile(
            '录像模式',
            'select.record',
            '没有录制',
            'video',
            { options: ['没有录制', '移动录制', '一直录制'] },
            'record',
          ),
        ],
      },
      {
        title: '活动与侦测',
        icon: 'motion-sensor',
        items: [
          motion,
          tile('移动侦测', 'switch.detect', 'on', 'motion-sensor'),
          tile('夜间提醒', 'automation.notify', 'on', 'bell-outline'),
        ],
      },
    ],
  },
  environment: {
    rooms,
    groups: [
      graph(
        '24 小时温度',
        'thermometer',
        rooms.map((r) => r.temp),
      ),
      graph(
        '24 小时湿度',
        'water-outline',
        rooms.map((r) => r.humidity),
      ),
    ],
  },
  batteries: { batteries },
  ops: {
    hermes: true,
    codex: 'codex',
    operations: { prefix: 'sensor.demo_' },
    display: displayControls,
    minecraft: { prefix: 'sensor.demo_mc_', address: 'play.example.org' },
    hostName: '家庭服务器',
    hostDescription: '演示主机',
    groups: [{ items: ops }, graph('宽带速率', 'wan', ['sensor.host_down', 'sensor.host_upload'])],
  },
}
for (const [path, view] of Object.entries(views))
  Object.assign(view, { type: 'custom:feng-panel', path, lampIds })

for (const [name, alias, glyph, state, last] of [
  ['timer', '照明 · 阅读灯定时', 'lightbulb-night-outline', 'on', 12],
  ['porch', '照明 · 门廊感应灯', 'outdoor-lamp', 'off', 42],
  ['notify', '提醒 · 阳台有雨', 'weather-pouring', 'on', null],
  ['water', '提醒 · 浇花时间', 'watering-can-outline', 'on', 136],
  ['battery', '系统 · 电量不足', 'battery-alert-variant-outline', 'unavailable', null],
  ['backup', '系统 · 备份完成', 'cloud-check-outline', 'on', 288],
]) {
  add('automation.' + name, state, {
    id: 'demo_' + name,
    friendly_name: alias,
    icon: glyph,
    current: 0,
    last_triggered: last ? new Date(Date.now() - last * 60000).toISOString() : null,
  })
}
