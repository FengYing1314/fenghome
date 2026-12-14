// 静态房间是布局基础。清单和 HA 标签使用同一条增量接入路径。
const domains = {
  lamp: ['light', 'switch'],
  outlet: ['switch'],
  room: ['sensor', 'binary_sensor', 'event', 'climate', 'switch', 'select'],
  battery: ['sensor'],
}
const icons = {
  sensor: 'gauge',
  binary_sensor: 'checkbox-marked-circle-outline',
  event: 'history',
  climate: 'air-conditioner',
  switch: 'power',
  select: 'tune-variant',
  lamp: 'lightbulb-outline',
  outlet: 'power-socket-outline',
  battery: 'battery-medium',
}
const validId = /^[a-z][a-z0-9_]*\.[a-z0-9_]+$/
const cache = new WeakMap()

// 每个连接只读取一次实体索引。保留面板需要的字段，其他注册信息不进入缓存。
export async function labeledDevices(hass, labels) {
  const connection = hass.connection
  if (!labels || !connection) return []
  const key = JSON.stringify(labels)
  const prior = cache.get(connection)
  if (prior?.key === key) return prior.request
  const request = readLabels(hass, labels)
  cache.set(connection, { key, request })
  try {
    return await request
  } catch (err) {
    if (cache.get(connection)?.request === request) cache.delete(connection)
    throw err
  }
}

async function readLabels(hass, labels) {
  const entities = await hass.callWS({ type: 'config/entity_registry/list' })
  const selected = []
  for (const e of entities) {
    if (e.disabled_by || e.hidden_by) continue
    const kinds = Object.keys(domains).filter((k) => labels[k] && e.labels?.includes(labels[k]))
    if (kinds.length) selected.push({ e, kind: kinds.length === 1 ? kinds[0] : 'conflict' })
  }
  if (!selected.length) return []
  const devices = Object.keys(hass.devices || {}).length
    ? hass.devices
    : Object.fromEntries(
        (await hass.callWS({ type: 'config/device_registry/list' })).map((d) => [d.id, d]),
      )
  const areas = Object.keys(hass.areas || {}).length
    ? hass.areas
    : Object.fromEntries(
        (await hass.callWS({ type: 'config/area_registry/list' })).map((a) => [a.area_id, a]),
      )
  return selected.map(({ e, kind }) => {
    const attributes = hass.states[e.entity_id]?.attributes || {}
    const device = devices[e.device_id]
    const room = areas[e.area_id || device?.area_id]?.name
    const name =
      e.name || attributes.friendly_name || e.original_name || device?.name_by_user || device?.name
    let power
    if (kind === 'outlet' && e.device_id) {
      const meters = entities.filter(
        (m) =>
          m.device_id === e.device_id &&
          !m.disabled_by &&
          !m.hidden_by &&
          m.entity_id.startsWith('sensor.') &&
          hass.states[m.entity_id]?.attributes.device_class === 'power',
      )
      if (meters.length === 1) power = meters[0].entity_id
    }
    return { kind, room, name, entity: e.entity_id, power, icon: e.icon || attributes.icon }
  })
}

// 私有清单生成器与运行中的面板共用校验。实时单位和设备在线情况只在 HA 内判断。
export function checkDevice(entry, rooms) {
  const { kind, room, entity, name, power, icon } = entry || {}
  if (kind === 'conflict') return '仅选择一个面板标签'
  if (
    typeof entity !== 'string' ||
    !validId.test(entity) ||
    !Object.hasOwn(domains, kind) ||
    !domains[kind].includes(entity.split('.')[0])
  )
    return '实体类型不匹配'
  if (typeof name !== 'string' || !name.trim() || typeof room !== 'string' || !room.trim())
    return '请设置名称和区域'
  if (rooms && !rooms.includes(room)) return '尚未配置这个房间'
  if (
    power &&
    (kind !== 'outlet' ||
      typeof power !== 'string' ||
      !validId.test(power) ||
      !power.startsWith('sensor.'))
  )
    return '请核对功率传感器'
  if (icon && typeof icon !== 'string') return '请核对图标'
}

export function applyDevices(base, entries, states) {
  const issues = []
  if (!entries.length) return { page: base, issues }
  const page = structuredClone(base)
  const rooms = page.rooms?.map((r) => r.title) || page.deviceRooms
  const seen = new Set()
  for (const entry of entries) {
    const { kind, room, entity, power, icon } = entry || {}
    const warn = (msg) => issues.push((entry?.name || entity || '未命名设备') + ' · ' + msg)
    const issue = checkDevice(entry, rooms)
    if (issue) {
      warn(issue)
      continue
    }
    if (page.devicePinned?.includes(entity)) continue
    if (seen.has(entity)) {
      warn('清单内重复')
      continue
    }
    seen.add(entity)
    const domain = entity.split('.')[0],
      name = entry.name.trim()
    if (!Object.hasOwn(states, entity)) {
      warn('找不到实体')
      continue
    }
    if (power && states[power]?.attributes?.device_class !== 'power') {
      warn('请核对功率传感器')
      continue
    }
    const target = page.rooms?.find((r) => r.title === room)
    const fullName = name.startsWith(room) ? name : room + name
    const tile = {
      type: 'tile',
      entity,
      name: fullName,
      icon: icon || icons[kind] || icons[domain],
    }
    const has = (items) => items?.some((c) => c.entity === entity)
    if (kind === 'battery') {
      if (!page.batteries) continue
      if (states[entity].attributes.unit_of_measurement !== '%') {
        warn('电量需使用百分比')
        continue
      }
      if (!has(page.batteries)) page.batteries.push({ name: fullName, entity })
      continue
    }
    if (page.path === 'rooms') {
      if (page.rooms.some((r) => has(r.controls) || r.temp === entity || r.humidity === entity))
        continue
      if (kind === 'outlet') {
        tile.guard = 'socket'
        if (power) (page.powerMeters ??= {})[entity] = power
      } else if (domain === 'switch' && kind !== 'lamp') tile.guard = 'device'
      target.controls.push({ ...tile, name: fullName.slice(room.length) || name })
    }
    if (domain === 'climate' && page.path === 'overview' && !has(page.climate))
      page.climate.push(tile)
    if (kind !== 'lamp' || !['overview', 'lights', 'rooms'].includes(page.path)) continue
    page.lampIds ??= []
    if (target) target.lamps ??= []
    if (target && !target.lamps.includes(entity)) target.lamps.push(entity)
    if (!page.lampIds.includes(entity)) page.lampIds.push(entity)
    if (page.path === 'overview' && !has(page.lights)) page.lights.push(tile)
    if (page.path === 'lights' && !page.groups.some((g) => has(g.items))) {
      let group = page.groups.find((g) => g.title === room)
      if (!group) {
        group = { title: room, items: [] }
        page.groups.push(group)
      }
      group.items.push(tile)
    }
  }
  return { page, issues }
}
