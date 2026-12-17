// 仅用于本地预览，所有任务留在当前页内存中。
const seconds = () => Math.floor(Date.now() / 1000)
const tasks = [{
  id: 'demo', name: '早间简报', schedule: '0 8 * * 1-5', prompt: '整理各房间温度与离线设备',
  enabled: true, revision: '1', state: 'scheduled', deliver: 'weixin',
  next: seconds() + 3600, last: seconds() - 82800, result: 'ok',
}]
let revision = 1
export function demoHermes({ operation, job, values, revision: expected }) {
  const active = tasks.filter(t => t.enabled)
  if (operation === 'summary') {
    const usage = {}
    for (const [i,key] of ['day','week','month','all'].entries()) {
      const factor = [1,4,13,27][i]
      const model = { model: 'Demo Flash', calls: 14 * factor, input: 3200 * factor,
        output: 1630 * factor, read: 5210 * factor, write: 0 }
      usage[key] = { ...model, models: [model] }
    }
    return { billing: { clock: seconds(), amounts: { day: '0.0864', week: '0.3312', month: '1.139', all: '3.7567' } },
      status: 'running', weixin: 'connected', agents: 0, model: 'Demo Flash',
      count: tasks.length, enabled: active.length, next: active[0]?.next, scheduler: true,
      memory: 384 * 2 ** 20, uptime: 41000, usage }
  }
  const view = t => ({ ...t, actions: [t.enabled ? 'pause' : 'resume', 'update', 'delete', ...(t.enabled ? ['run'] : [])] })
  if (operation === 'tasks') return { items: tasks.map(view) }
  const t = tasks.find(t => t.id === job)
  if (operation !== 'create' && (!t || expected !== t.revision)) return { error: 'changed' }
  if (operation === 'detail') return { item: view(t) }
  const rev = String(++revision)
  if (operation === 'create') tasks.push({ ...values, id: rev, enabled: true, revision: rev, next: seconds() + 7200 })
  else {
    t.revision = rev
    if (operation === 'delete') tasks.splice(tasks.indexOf(t), 1)
    if (operation === 'run') Object.assign(t, { last: seconds(), result: 'ok' })
    if (operation === 'update') Object.assign(t, values)
    if (['pause','resume'].includes(operation)) {
      t.enabled = operation === 'resume'
      t.state = t.enabled ? 'scheduled' : 'paused'
      t.next = t.enabled ? seconds() + 3600 : null
    }
  }
  return { ok: true }
}
