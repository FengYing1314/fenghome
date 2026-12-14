// 迁移只读旧面板配置，不依赖当前设备状态。各页只携带本页实际使用的卡片。
export function migrate(config) {
  const first = config.views[0].cards[0]
  if (first.type === 'custom:feng-panel') return config
  const layout = first.source
  if (
    !layout ||
    !config.views.every(
      (v) =>
        v.cards.length === 1 &&
        v.cards[0].type === 'custom:feng-house' &&
        JSON.stringify(v.cards[0].source) === JSON.stringify(layout),
    )
  ) {
    throw Error('旧配置不一致，先逐页比较变更')
  }
  const pages = new Map(layout.views.map((v) => [v.path, v]))
  function groups(path) {
    return pages.get(path).sections.map(({ cards }) => {
      const heading = cards.find((c) => c.type === 'heading')
      if (!heading) throw Error('缺少标题 ' + path)
      return { title: heading.heading, icon: heading.icon, items: cards.filter((c) => c !== heading) }
    })
  }
  const page = (path) => groups(path).flatMap((g) => g.items)
  const overview = page('overview')
  const lighting = groups('lights')
  const lights = lighting.flatMap((g) => g.items.filter((c) => c.entity?.startsWith('switch.')))
  const lampIds = lights.map((c) => c.entity)
  if (lights.length !== 5 || new Set(lampIds).size !== lights.length) throw Error('灯控清单已变更')
  const rooms = groups('rooms').map((g, index) => {
    const temp = g.items.find((c) => c.name === '温度')
    const humidity = g.items.find((c) => c.name === '湿度')
    if (!temp || !humidity) throw Error('房间缺少温湿度 ' + g.title)
    return {
      title: g.title,
      icon: g.icon,
      index,
      temp: temp.entity,
      humidity: humidity.entity,
      lamps:
        lighting
          .find((l) => l.title === g.title)
          ?.items.filter((c) => lampIds.includes(c.entity))
          .map((c) => c.entity) || [],
      controls: g.items.filter((c) => c !== temp && c !== humidity),
    }
  })
  const ops = groups('ops')
  const op = ops.flatMap((g) => g.items)
  const metricPrefix = op
    .find((c) => c.entity?.endsWith('_router_ram'))
    ?.entity.slice(0, -'router_ram'.length)
  if (!metricPrefix) throw Error('无法识别运维传感器前缀')
  const battery = page('batteries').find((c) => c.type === 'entities').entities
  // 总览缺图标时复用房间内同一设备的图标。
  const icons = new Map(rooms.flatMap((r) => r.controls.map((c) => [c.entity, c.icon])))
  const withIcon = (c) => (c.icon || !icons.get(c.entity) ? c : { ...c, icon: icons.get(c.entity) })
  const bindings = {
    overview: {
      rooms: rooms.map(({ controls, ...room }) => room),
      lights,
      lampIds,
      batteries: battery,
      assist: overview.find((c) => c.tap_action?.action === 'assist').tap_action,
      weather: overview.find((c) => c.type === 'weather-forecast').entity,
      camera: page('camera').find((c) => c.type === 'picture-entity').entity,
      climate: overview.filter((c) => c.entity?.startsWith('climate.')).map(withIcon),
      activity: groups('overview')
        .find((g) => g.title === '门窗与活动')
        .items.map(withIcon),
      metricPrefix,
      system: overview.filter((c) => c.entity?.startsWith(metricPrefix)),
      backup: op.find(
        (c) => c.entity?.includes('last_successful_automatic_backup') && !c.entity.endsWith('size'),
      ).entity,
    },
    rooms: { rooms, lampIds },
    lights: { groups: lighting, lampIds },
    camera: { groups: groups('camera') },
    environment: {
      groups: groups('environment'),
      rooms: rooms.map(({ title, temp, humidity }) => ({ title, temp, humidity })),
    },
    batteries: { batteries: battery },
    ops: { groups: ops, metricPrefix },
  }
  const present = JSON.stringify(bindings)
  for (const v of layout.views) {
    for (const { cards } of v.sections)
      for (const item of cards) {
        if (item.entity && !present.includes(JSON.stringify(item.entity))) {
          throw Error('无法迁移原有实体 ' + item.entity)
        }
      }
  }
  const views = config.views.map((v) => {
    if (!bindings[v.path]) throw Error('未知页面 ' + v.path)
    return { ...v, cards: [{ type: 'custom:feng-panel', path: v.path, ...bindings[v.path] }] }
  })
  return { ...config, views }
}
