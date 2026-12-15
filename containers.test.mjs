import test from 'node:test'
import assert from 'node:assert/strict'
import { canManage, memorySize, allowed } from './containers.js'

test('管理员且有集成才显示管理入口', () => {
  const config = { components: ['feng_containers'] }
  assert.equal(canManage({ config, user: { is_admin: true } }), true)
  assert.equal(canManage({ config, user: { is_admin: false } }), false)
  assert.equal(canManage({ user: { is_admin: true } }), false)
})

test('容器操作取当前状态和后端授权的交集，HA 始终只读', () => {
  const sample = { state: 'running', actions: ['start', 'remove', 'restart', 'stop'] }
  assert.deepEqual(allowed(sample), ['restart', 'stop'])
  assert.deepEqual(allowed({ ...sample, kind: 'home' }), [])
  assert.deepEqual(allowed({ ...sample, state: 'exited' }), ['start'])
  assert.deepEqual(allowed({ ...sample, state: 'restarting' }), [])
  assert.deepEqual(allowed({ ...sample, actions: ['stop'] }), ['stop'])
  assert.deepEqual(allowed({ state: 'running' }), [])
})

test('内存显示保留零值并区分未知读数', () => {
  assert.equal(memorySize(0), '0 MiB')
  assert.equal(memorySize(1536 * 1048576), '1.50 GiB')
  assert.equal(memorySize(null), '—')
})
