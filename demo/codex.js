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
      cache_input: 12200000 * scale,
      reasoning: 255000 * scale,
      calls: 176 * scale,
      threads: 8 * scale,
      timed_calls: 48 * scale,
      timed_ms: 150000 * scale,
      timed_output: 7560 * scale,
      models: [
        {
          model: 'GPT-5.4',
          provider: 'openai',
          total: 7400000 * scale,
          input: 7000000 * scale,
          cached: 5250000 * scale,
          timed_calls: 27 * scale,
          timed_ms: 80000 * scale,
          timed_output: 3840 * scale,
          calls: 92 * scale,
        },
        {
          model: 'GPT-5.4 mini',
          provider: 'gateway',
          total: 3600000 * scale,
          input: 3400000 * scale,
          cached: 2380000 * scale,
          timed_calls: 16 * scale,
          timed_ms: 45000 * scale,
          timed_output: 2790 * scale,
          calls: 54 * scale,
        },
        {
          model: 'GPT-5.3 Codex',
          provider: 'cloudflare',
          total: 1840000 * scale,
          input: 1800000 * scale,
          cached: 910000 * scale,
          timed_calls: 5 * scale,
          timed_ms: 25000 * scale,
          timed_output: 930 * scale,
          calls: 30 * scale,
        },
      ],
    }
    for (const model of periods[id].models) model.cache_input = model.input
    periods[id].channels = periods[id].models.map((model, i) => ({
      ...model,
      ttft_calls: model.timed_calls,
      ttft_ms: ([1240, 850, 2670][i] + (scale - 1) * 10) * model.timed_calls,
      requests: model.calls,
      timeouts: i * scale,
      retries: (i + 1) * scale,
      elapsed_calls: model.calls - (i + 1) * scale,
      elapsed_ms: (model.calls - (i + 1) * scale) * [6210, 3690, 9340][i],
      last10_calls: Math.min(10, model.timed_calls),
      last10_output: i === 2 && scale === 1 ? 930 : [1510, 2352, 2050][i],
      last10_ms: i === 2 && scale === 1 ? 25000 : [30000, 35000, 50000][i],
      observed_since: now - 7200 * scale,
    }))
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
    ['记账本 · 主会话', 'stalled', 'GPT-5.3 Codex'],
    ['书影音 · Atlas', 'done', 'GPT-5.4 mini'],
    ['天气站 · 主会话', 'stopped', 'GPT-5.3 Codex'],
  ].map(([label, stage, model], i) => ({
    key: 'demo' + i,
    label,
    stage,
    model,
    effort: 'high',
    worker: i === 1 || i === 4,
    provider: model.includes('mini') ? 'gateway' : model.includes('Codex') ? 'cloudflare' : 'openai',
    started: now - 3600 * (i + 1),
    last: now - [4, 12, 398, 180, 1500, 8200][i],
    paired: true,
    last_ttft_ms: 1240 + i * 125,
    last_output: 115 + i,
    last_ms: 2500,
    last_input: 10000,
    last_cached: 9150,
    sample_at: now - 480 - i * 600 - (i === 5 ? 5000 : 0),
    context: 94722 + i * 4000,
    window: 260000,
  }))
  return {
    clock: now,
    status: 'online',
    auto_ready: true,
    auto_workers: false,
    alerts: [{
      id: '0123456789abcdef01234567',
      label: 'Cloudflare · ' + rows[3].label,
      last: rows[3].last,
      stage: 'headers',
      managed: true,
    }],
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
