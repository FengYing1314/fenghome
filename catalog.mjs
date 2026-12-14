import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { checkDevice } from './devices.js'

// 输入是 HA 的仪表盘 JSON。只生成新文件，不写 HA 存储或发出联网请求。
export function withCatalog(dashboard, entries) {
  const next = structuredClone(dashboard)
  const panels = next.views
    .flatMap((v) => v.cards || [])
    .filter((c) => c.type === 'custom:feng-panel')
  const rooms = panels.find((c) => c.path === 'rooms')?.rooms?.map((r) => r.title)
  if (!rooms?.length || new Set(rooms).size !== rooms.length) throw Error('需要名称唯一的房间列表')
  if (!Array.isArray(entries)) throw Error('设备清单应为数组')
  const seen = new Set()
  for (const [index, entry] of entries.entries()) {
    const issue = checkDevice(entry, rooms)
    if (issue) throw Error('第 ' + (index + 1) + ' 项，' + issue)
    if (seen.has(entry.entity)) throw Error('第 ' + (index + 1) + ' 项，清单内重复')
    seen.add(entry.entity)
  }
  for (const panel of panels) {
    if (!['rooms', 'lights', 'batteries', 'overview'].includes(panel.path)) continue
    panel.deviceRooms = rooms
    panel.catalog = entries
  }
  return next
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [source, manifest, output] = process.argv.slice(2)
  if (!output) throw Error('用法 node catalog.mjs dashboard.json devices.json next.json')
  const read = async (file) => JSON.parse(await readFile(file, 'utf8'))
  const result = withCatalog(await read(source), await read(manifest))
  await writeFile(output, JSON.stringify(result, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
}
