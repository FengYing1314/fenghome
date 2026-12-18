// 完全虚构的会话与用量，仅供本地预览。
export function demoCodex() {
  const now = Math.floor(Date.now() / 1000)
  const periods = {}
  for (const [id, scale] of Object.entries({ day: 1, week: 5, month: 20, all: 100 })) {
    periods[id] = {
      total: 12840000 * scale,
      input: 12200000 * scale,
      output: 640000 * scale,
      cached: 8540000 * scale,
      reasoning: 255000 * scale,
      calls: 176 * scale,
      threads: 8 * scale,
      models: [
        { model: 'GPT-5.4', provider: 'openai', total: 7400000 * scale, calls: 92 * scale },
        { model: 'GPT-5.4 mini', provider: 'gateway', total: 3600000 * scale, calls: 54 * scale },
        { model: 'GPT-5.3 Codex', provider: 'openai', total: 1840000 * scale, calls: 30 * scale },
      ],
    }
  }
  const days = [4, 6, 8, 5, 9, 6, 4, 8, 10, 14, 7, 10, 5, 12.84].map((n, i) => ({
    date: new Date(Date.UTC(2026, 10, i + 1)).toISOString().slice(0, 10),
    total: n * 1e6,
    calls: Math.round(n * 13.72),
  }))
  const rows = [
    ['家庭面板 · 主会话', 'running', 'GPT-5.4'],
    ['家庭面板 · Vega', 'tool', 'GPT-5.4 mini'],
    ['书影音 · 主会话', 'waiting', 'GPT-5.4'],
    ['记账本 · 主会话', 'done', 'GPT-5.3 Codex'],
    ['书影音 · Atlas', 'done', 'GPT-5.4 mini'],
    ['天气站 · 主会话', 'stopped', 'GPT-5.3 Codex'],
  ].map(([label, stage, model], i) => ({
    key: 'demo' + i,
    label,
    stage,
    model,
    effort: 'high',
    worker: i === 1 || i === 4,
    provider: model.includes('mini') ? 'gateway' : 'openai',
    started: now - 3600 * (i + 1),
    last: now - [4, 12, 398, 1200, 1500, 8200][i],
    context: 94722 + i * 4000,
    window: 260000,
  }))
  return {
    clock: now,
    status: 'online',
    route: 'relay',
    proxy: 1,
    alerts: [],
    recovering: 0,
    activity: { running: 2, waiting: 1, workers: 1, desktop: true, asof: now, rows },
    quota: {
      asof: now - 120,
      windows: [
        { seconds: 18000, used: 26, reset: now + 7400 },
        { seconds: 604800, used: 58, reset: now + 259200 },
      ],
    },
    usage: { periods, since: '2026-08-07', asof: now, days },
    spend: {
      asof: now,
      limited: true,
      balance: 91.22,
      amounts: { day: 2.85, week: 11.61, month: 38.47, all: 119.47 },
    },
  }
}
