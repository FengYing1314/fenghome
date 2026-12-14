// 只从当前用户可见的 HA 状态构建目录。不加载规则内容、动作参数或历史记录。
export const ruleFilters = { all: '全部', on: '已启用', off: '已停用', unavailable: '不可用' }

export function ruleState(state) {
  return state === 'on' || state === 'off' ? state : 'unavailable'
}

export function ruleStatus(state) {
  if (Number(state?.attributes?.current) > 0)
    return state.state === 'off' ? '已停用 · 仍在执行' : '执行中'
  return ruleFilters[ruleState(state?.state)]
}

export function lastRun(value, timeZone) {
  if (!value) return '暂无记录'
  const when = new Date(value)
  if (!Number.isFinite(+when)) return '时间未知'
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(when)
}

// 仅名称、原生编辑 ID 和图标变化需要重建布局，状态、时间与计数就地更新。
export function ruleIndex(states, panel, admin) {
  const groups = (panel.groups || []).map((group) => ({ ...group, items: [] }))
  const rest = { title: groups.length ? '其他自动化' : '所有规则', items: [] }
  const entries = Object.keys(states)
    .filter((id) => id.startsWith('automation.'))
    .sort()
  for (const entity of entries) {
    const attrs = states[entity].attributes
    const name = attrs.friendly_name?.trim() || entity
    const group = groups.find((g) => g.prefix && name.startsWith(g.prefix)) || rest
    const id = admin && attrs.id != null ? String(attrs.id) : ''
    const edit = id && id !== 'new' && !/^\.{1,2}$/.test(id) ? encodeURIComponent(id) : ''
    group.items.push({
      entity,
      name,
      edit,
      icon: panel.icons?.[entity] || attrs.icon || group.icon || 'robot-outline',
    })
  }
  return [...groups, rest].filter((g) => g.items.length)
}
