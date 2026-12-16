import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  amount,
  duration,
  freshSample,
  flowReading,
  flowHistory,
  gameMetric,
  gameStatus,
  metric,
  number,
  speed,
  trend,
} from './metrics.js'
import { migrate } from './migrate.mjs'

test('离线、缺失和 0 分开处理', () => {
  for (const state of ['unknown', 'unavailable', 'invalid', '', undefined, null])
    assert.equal(number(state), null)
  assert.equal(number('0'), 0)
  assert.deepEqual(metric({ states: {} }, 'sensor.host_battery'), ['暂无数据', ''])
  assert.deepEqual(metric({ states: { a: { state: 'unavailable' } } }, 'a'), ['离线', ''])
})
test('时长按分钟进位，计数和单位不显示多余小数', () => {
  assert.equal(duration(2.15), '2 小时 9 分')
  assert.equal(duration(23.999), '1 天 0 小时')
  assert.deepEqual(speed(0.138), ['138', 'Kbit/s'])
  assert.deepEqual(speed(18.218), ['18.22', 'Mbit/s'])
  assert.deepEqual(amount(1024 ** 3), ['1', 'GiB'])
  const read = (k, v) => metric({ states: { [k]: { state: v, attributes: {} } } }, k)
  assert.deepEqual(read('sensor.host_leases', '15.0'), ['15', '个'])
  assert.deepEqual(read('sensor.host_current', '-32.7'), ['-32.7', 'mA'])
})
test('上下行共用尺度，缺数与断线不补零或连线', () => {
  assert.equal(trend([[], []], 3600), null)
  const [a, b] = trend(
    [
      [
        { s: '10', lu: 120 },
        { s: 'unknown', lu: 180 },
        { s: '0', lu: 240 },
        { s: '1', lu: 600 },
      ],
      [
        { s: '5', lu: 120 },
        { s: '5', lu: 180 },
      ],
    ],
    3600,
  )
  assert.equal(a, 'M10.0 4.0M20.0 49.0M50.0 44.5')
  assert.equal(b, 'M10.0 26.5L15.0 26.5')
})
test('拒绝丢弃不一致的旧配置，已迁移时不重复生成', () => {
  let v = (source) => ({ cards: [{ type: 'custom:feng-house', source }] })
  assert.throws(() => migrate({ views: [v({ a: 1 }), v({ a: 2 })] }), /不一致/)
  const current = { views: [{ cards: [{ type: 'custom:feng-panel' }] }] }
  assert.equal(migrate(current), current)
})

test('游戏服保留空服的零值，断线和过期独立显示', () => {
  assert.equal(gameStatus('100', 'idle', 110), '空闲')
  assert.equal(gameStatus(100, 'online', 110), '在线')
  assert.equal(gameStatus(100, 'offline', 110), '离线')
  assert.equal(gameStatus(100, 'online', 220), '数据过期')
  assert.equal(gameStatus(null, 'idle', 110), '数据过期')
  assert.equal(gameMetric('players', '0', { slots: 8 }), '0 / 8')
  assert.equal(gameMetric('players', 'unavailable', { slots: 8 }), '—')
  assert.equal(gameMetric('mspt', '0.25'), '0.25 ms')
  assert.equal(gameMetric('mem', '1536'), '1.5 GiB')
  assert.equal(gameMetric('uptime', '3780'), '1 小时 3 分')
})

test('宽带与代理独立检查时效，空用量和采集缺口分别显示', () => {
  assert.equal(freshSample('900', 1000), true)
  assert.equal(freshSample(1006, 1000), false)
  assert.equal(flowReading(null, 1000).total, undefined)
  assert.equal(flowReading({ rx: null, tx: 1, last: 980 }, 1000).total, undefined)
  assert.equal(flowReading({ rx: 5, tx: 6, last: 820 }, 1000).note, '采集已过期')
  assert.equal(flowReading({ rx: 0, tx: 0, last: 821 }, 1000).total, 0)
  assert.deepEqual(flowReading({ rx: 10, tx: 4, since: '04/02 13:00', gap: true, last: 990 }, 1000),
    { total: 14, rx: 10, tx: 4, note: '自 04/02 13:00 · 部分时段缺数' })
  assert.deepEqual(flowHistory([['01', 2, 1, null, null], ['02', 0, 0, 0, 0]]), [
    { label: '02', wan: 0, proxy: 0 }, { label: '01', wan: 3, proxy: null },
  ])
})
