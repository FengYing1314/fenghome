import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { views } from '../demo/data.js'

const screenshots = process.argv.includes('--screenshots')
const screensOnly = process.argv.includes('--display-shots')
const flowsOnly = process.argv.includes('--flow-shots')
const gamesOnly = process.argv.includes('--game-shots')
const browser = await chromium.launch({ executablePath: process.env.FENGHOME_BROWSER || undefined })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  // 只为独立预览提供本地资源，任何外网或 HA 请求都不能离开测试页。
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    const file = url.pathname.slice(1)
    if (
      url.origin !== 'http://preview.test' ||
      !/^(?:(?:demo\/)?[\w-]+\.(?:html|js)|node_modules\/@mdi\/js\/mdi\.js)$/.test(file)
    )
      return route.abort()
    return route.fulfill({
      contentType: file.endsWith('.js') ? 'text/javascript' : 'text/html',
      body: await readFile(file),
    })
  })
  await page.goto('http://preview.test/demo/index.html?page=rooms')
  const first = (q) => page.locator(q).first()
  const show = async (name, theme) =>
    page.evaluate(
      ({ name, theme }) => {
        localStorage.setItem('feng-home-mode', theme)
        history.replaceState(null, '', '?page=' + name)
        dispatchEvent(new PopStateEvent('popstate'))
      },
      { name, theme },
    )
  const shot = async (file) => {
    if (
      (process.argv.includes('--codex-shots') && file.includes('codex')) ||
      screenshots ||
      (flowsOnly && /^(01|02|03|07|08|11|12)-/.test(file)) ||
      (screensOnly && file.includes('display')) ||
      (gamesOnly && file.includes('server')) ||
      (process.argv.includes('--hermes-shots') && file.includes('hermes')) ||
      (process.argv.includes('--ops-shots') && file.includes('operations'))
    )
      await page.screenshot({ path: 'docs/' + file + '.png', animations: 'disabled' })
  }
  await first('.room-panel').waitFor()
  let count = 0
  for (const width of [320, 360, 390, 430, 720, 721, 820, 930, 1060, 1120, 1121, 1450, 2070]) {
    await page.setViewportSize({ width, height: width <= 720 ? 844 : 842 })
    for (const name of Object.keys(views)) {
      await show(name, width === 390 || width === 1120 ? 'light' : 'dark')
      const issues = await page.evaluate((path) => {
        const panel = document.querySelector('feng-panel')
        const root = panel.shadowRoot
        if (panel.config.path !== path || !root.querySelector('h1')) return ['页面未加载']
        if (path === 'codex') {
          root.querySelector('.cx-channel').open = true
          root.querySelector('.cx-session').open = true
        }
        const list = root.querySelectorAll(
          'button,.panel,.ctrl,nav,main,.ac-top,.wrap,.room-stats,.display-panel,.cx-channel,.cx-session-rates',
        )
        const bad = [...list]
          .filter(
            (el) =>
              el.clientWidth &&
              (el.scrollWidth > el.clientWidth + 2 ||
                el.getBoundingClientRect().right > innerWidth + 1),
          )
          .map((el) => el.className)
        for (const node of root.querySelectorAll('button,small,b,strong,span,summary')) {
          if (node.clientWidth && node.textContent.trim() && parseFloat(getComputedStyle(node).fontSize) < 14)
            bad.push('文字过小 ' + node.className)
        }
        if (innerWidth <= 720) {
          const dock = root.querySelector('nav').getBoundingClientRect()
          const content = root.querySelector('.wrap').getBoundingClientRect()
          if (dock.height === 0 || dock.bottom > innerHeight + 1 || dock.top < content.bottom - 1)
            bad.push('移动导航遮挡')
          if (root.querySelectorAll('nav [aria-current=page]').length !== 1)
            bad.push('当前页面标识')
        }
        return bad
      }, name)
      assert.deepEqual(issues, [], name + ' ' + width + 'px ' + issues.join(','))
      if (name === 'ops') {
        assert.equal(await page.locator('.game-value').count(), 8)
        assert.equal(await first('.game-value strong').textContent(), '3 / 8')
        if ((gamesOnly || screenshots) && [390, 1450].includes(width)) {
          await first('.game-panel summary').click()
          await first('.game-panel').evaluate(node => node.scrollIntoView({ block: 'start' }))
          await shot(width === 390 ? '09-server' : '10-server')
          await first('.game-panel summary').click()
        }
      }
      if (width === 1450 && name === 'automations') await shot('05-automations')
      if (width === 390 && name === 'automations') await shot('06-automations')
      if (width === 390 && name === 'overview') await shot('11-overview')
      if (width === 1450 && name === 'rooms') await shot('01-rooms')
      if (width === 390 && name === 'batteries') await shot('04-batteries')
      count++
    }
  }
  for (const width of [390, 1450]) {
    await page.reload()
    await first('feng-panel').waitFor()
    await page.setViewportSize({ width, height: 844 })
    await show('ops', width === 390 ? 'light' : 'dark')
    await first('header .cx-link').click()
    await first('.cx-usage').waitFor()
    assert.match(await first('.cx-kpis').textContent(),/正文输出速度50.4 tok\/s缓存命中率70%/)
    await shot(width === 390 ? '18-codex' : '19-codex')
    const auto = page.getByRole('switch', { name: '自动停止并继续', exact: true })
    assert.equal(await auto.getAttribute('aria-checked'), 'true')
    assert.match(await auto.textContent(), /仅主会话.*停滞 5 分钟后尝试一次/)
    const autoBounds = await auto.boundingBox()
    assert.ok(autoBounds.width > 200 && autoBounds.height >= 48 && autoBounds.y + autoBounds.height < 660)
    await auto.click()
    await first('.cx-auto[aria-busy=true][aria-checked=true]').waitFor()
    await first('.cx-auto[aria-busy=false][aria-checked=false]').waitFor()
    await auto.press('Space')
    await first('.cx-auto[aria-busy=false][aria-checked=true]').waitFor()
    assert.equal(await page.locator('dialog[open]').count(), 0)
    await page.evaluate(() => {
      const panel = document.querySelector('feng-panel')
      panel.cxData.auto_ready = false
      panel.sync(true)
    })
    assert.match(await auto.textContent(), /暂不可用/)
    await page.evaluate(() => {
      const panel = document.querySelector('feng-panel')
      const key = 'input_boolean.codex_auto_resume'
      const states = { ...panel.hass.states }
      delete states[key]
      panel.hass = { ...panel.hass, states }
    })
    assert.equal(await auto.isEnabled(), false)
    await page.evaluate(() => {
      const panel = document.querySelector('feng-panel')
      const key = 'input_boolean.codex_auto_resume'
      panel.cxData.auto_ready = true
      panel.cxData.auto_workers = true
      panel.hass = { ...panel.hass, states: { ...panel.hass.states, [key]: { state: 'on' } } }
    })
    assert.equal(await auto.isEnabled(), true)
    assert.equal(await auto.getAttribute('aria-checked'), 'true')
    assert.doesNotMatch(await auto.textContent(), /仅主会话|暂不可用/)
    const channel = first('.cx-channel[data-section="channel-openai"]')
    const summary = channel.locator('summary')
    assert.equal(await page.locator('.cx-channel').count(), 3)
    assert.match(await summary.textContent(), /OpenAI首 Token 延迟1.24 s正文速度48.0 tok\/s缓存命中率75%超时率0%/)
    assert.ok((await summary.boundingBox()).height >= 48)
    await first(width === 390 ? '.cx-channels' : '.cx-usage').evaluate(node => node.scrollIntoView({ block: 'start' }))
    await shot(width === 390 ? '20-codex-channels' : '21-codex-channels')
    await summary.click()
    await channel.locator('.cx-channel-body').waitFor()
    assert.match(await channel.textContent(), /近 10 条正文速度50.3 tok\/s/)
    await first('.cx-tabs [data-value=week]').click()
    assert.match(await first('.cx-channels .cx-heading').textContent(), /渠道表现本周/)
    assert.match(await summary.textContent(), /首 Token 延迟1.28 s/)
    assert.equal(await channel.locator('.cx-channel-body').isVisible(), true)
    await summary.focus()
    await page.evaluate(async () => {
      const panel = document.querySelector('feng-panel')
      const { changeCodex } = await import('/codex.js')
      const rows = panel.cxData.usage.periods.week.channels
      rows[0].timeouts = 23
      rows.reverse()
      changeCodex(panel, panel.shadowRoot.querySelector('.cx-tabs [aria-pressed=true]'))
    })
    assert.match(await summary.textContent(), /超时率5%/)
    assert.equal(await channel.locator('summary:focus').count(), 1)
    await summary.press('Enter')
    assert.equal(await channel.locator('.cx-channel-body').isVisible(), false)
    assert.match(await first('.cx-kpis').textContent(), /枫莹 API 本周扣费/)
    assert.match(await first('.cx-alerts').textContent(), /Cloudflare.*等待首个响应.*仅停止本轮，在原会话继续/)
    const resume = first('.cx-alerts button')
    assert.equal(await resume.textContent(), '停止并继续')
    const bounds = await resume.boundingBox()
    assert.ok(bounds.height >= (width === 390 ? 48 : 44) && bounds.width >= 120)
    await first('.cx-session summary').click()
    await first('.cx-usage summary').click()
    await first('.cx-detail-grid').waitFor()
    await first('.cx-context').waitFor()
    assert.match(await first('.cx-session-rates').textContent(),/首 Token 延迟.*正文速度.*缓存命中率91.5%/)
    await first('.cx-filter').click()
    assert.equal(await page.locator('.cx-session').count(),4)
    assert.match(await first('.cx-session summary').textContent(), /Cloudflare.*疑似卡住/)
    await first('.cx-chart input').press('Home')
    assert.match(await first('.cx-date').textContent(),/11\/01/)
    await resume.click()
    await first('.cx-alerts button:disabled:has-text("已提交")').waitFor()
    assert.equal(await page.locator('dialog[open]').count(), 0)
    assert.equal(await first('.cx-filter').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('.cx-session[open]').count(), 1)
    await page.evaluate(()=>{
      const host=document.querySelector('feng-panel')
      const saved=host.shadowRoot.querySelector('.cx-session[open] summary')
      saved.dataset.keepFocus='yes'
    })
    await first('.cx-refresh').click()
    assert.equal(await resume.textContent(), '已提交')
    assert.equal(await page.locator('.cx-session[open] summary[data-keep-focus=yes]').count(),1)
    await first('.cx-session[open]').waitFor()
    assert.equal(await first('.cx-tabs [aria-pressed=true]').textContent(),'本周')
    assert.match(await first('.cx-date').textContent(),/11\/01/)
    // 模拟桌面快照变更，原会话恢复、另一条会话停滞，已展开的详情仍归属原会话。
    await page.evaluate(async () => {
      const panel = document.querySelector('feng-panel')
      const { changeCodex } = await import('/codex.js')
      const rows = panel.cxData.activity.rows
      rows.find(r => r.stage === 'stalled').stage = 'running'
      rows.find(r => r.stage === 'tool').stage = 'stalled'
      changeCodex(panel, panel.shadowRoot.querySelector('.cx-tabs [aria-pressed=true]'))
    })
    assert.match(await first('.cx-session summary').textContent(), /Vega.*疑似卡住/)
    assert.match(await first('.cx-session[open] summary').textContent(), /Cloudflare.*运行中/)
    await first('.cx-filter').click()
    assert.equal(await page.locator('.cx-session').count(),6)
    await first('.cx-tabs [data-value=day]').click()
    await first('.cx-chart input').press('End')
    await first(width === 390 ? 'nav [data-key=ops]' : 'header .cx-link').click()
    await first('.game-panel').waitFor()
    await show('rooms', width === 390 ? 'light' : 'dark')
    const mode = first('[data-field=mode]')
    await mode.click()
    await first('.pick').waitFor()
    const menu = await first('.picker-dialog').boundingBox()
    const trigger = await mode.boundingBox()
    if (width === 390) assert.ok(Math.abs(menu.y + menu.height - 844) < 2)
    else
      assert.ok(
        Math.abs(menu.x + menu.width - trigger.x - trigger.width) < 2,
        '模式菜单应对齐触发按钮',
      )
    if (width === 390) await shot('02-mode')
    else {
      // 模拟 HA 侧栏展开与收起。窗口本身不变，只有面板实际可用宽度变化。
      for (const padding of ['256px', '0px']) {
        await page.evaluate((pad) => {
          document.body.style.paddingLeft = pad
          return new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          )
        }, padding)
        const after = await first('.picker-dialog').boundingBox()
        const button = await mode.boundingBox()
        assert.ok(
          Math.abs(after.x + after.width - button.x - button.width) < 2,
          '侧栏变化后仍应对齐',
        )
      }
    }
    await page.keyboard.press('Escape')
    await first('[data-guard=socket]').click()
    await first('.confirm-device[open]').waitFor()
    if (width === 390) await shot('03-confirm')
    await first('.confirm-device [value=cancel]').click()
    assert.equal(await first('[data-guard=socket]').getAttribute('aria-checked'), 'true')
    await first('[data-do=fridge]').click()
    await first('.fridge-dialog .choice').click()
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('dialog[open]').count(), 1)
    await page.keyboard.press('Escape')
    await first('[data-do=theme]').click()
    await first('[data-key=iris]').click()
    await first('.done').click()
    assert.equal(await first('feng-panel').getAttribute('data-color'), 'iris')
    await first('[data-do=theme]').click()
    await first('[data-key=blue]').click()
    await first('.done').click()
    await mode.click()
    await first('.pick[data-mode=cool]').click()
    await page.waitForFunction(() =>
      document
        .querySelector('feng-panel')
        .shadowRoot.querySelector('[data-field=mode]')
        .textContent.includes('制冷'),
    )
    await first('[data-do=warmer]').click()
    await page.waitForFunction(() =>
      document
        .querySelector('feng-panel')
        .shadowRoot.querySelector('.ac-adjust')
        .textContent.includes('23.5'),
    )
    await first('[data-do=cooler]').click()
    await page.waitForFunction(
      () =>
        !document.querySelector('feng-panel').shadowRoot.querySelector('[data-do=warmer]').disabled,
    )
    await mode.click()
    await first('.pick[data-mode=heat]').click()
    await page.waitForFunction(() =>
      document
        .querySelector('feng-panel')
        .shadowRoot.querySelector('[data-field=mode]')
        .textContent.includes('制热'),
    )
  }
  for (const width of [390, 1450]) {
    await page.setViewportSize({ width, height: 844 })
    await show('automations', width === 390 ? 'light' : 'dark')
    const search = first('.rule-search input')
    const visible = page.locator('.rule-item:visible')
    assert.equal(await visible.count(), 6)
    await search.fill('日常提醒')
    assert.equal(await visible.count(), 2)
    await first('.rule-filter[data-key=off]').click()
    await first('[data-do=rule-reset]').click()
    assert.equal(await visible.count(), 6)
    assert.ok(await first('.rule-item[data-state=unavailable] .toggle').isDisabled())
    const toggle = first('.rule-item[data-id="automation.timer"] .toggle')
    await toggle.click()
    await page.keyboard.press('Escape')
    await first('.confirm-device').waitFor({ state: 'detached' })
    assert.equal(await toggle.getAttribute('aria-checked'), 'true')
    await toggle.click()
    await first('.confirm-device [value=accept]').click()
    await first('.rule-item[data-id="automation.timer"][data-state=off]').waitFor()
    await toggle.click()
    await first('.rule-item[data-id="automation.timer"][data-state=on]').waitFor()
    await search.fill('新规则')
    await page.evaluate(() => {
      const el = document.querySelector('feng-panel')
      el.hass = {
        ...el.hass,
        states: {
          ...el.hass.states,
          'automation.extra': {
            entity_id: 'automation.extra',
            attributes: { friendly_name: '新规则 <x>' },
            state: 'on',
          },
        },
      }
    })
    assert.equal(await visible.count(), 1)
    assert.equal(await visible.locator('.rule-action').count(), 0)
    assert.equal(await visible.locator('b').textContent(), '新规则 <x>')
    await page.evaluate(() => {
      const el = document.querySelector('feng-panel')
      const states = { ...el.hass.states }
      delete states['automation.extra']
      el.hass = { ...el.hass, states }
    })
    await search.fill('')
    assert.equal(await visible.count(), 6)
  }
  // 重置标签测试覆盖的 WebSocket 模拟实现。
  await page.goto('http://preview.test/demo/index.html?page=ops')
  for (const width of [320, 390, 1450]) {
    await page.setViewportSize({ width, height: 844 })
    const theme = width === 1450 ? 'dark' : 'light'
    await show('overview', theme)
    const button = first('.display-action')
    const report = first('.display-readout')
    const glyph = button.locator('ha-icon path')
    const blankIcon = await glyph.getAttribute('d')
    assert.ok(await button.isEnabled())
    assert.equal(await button.textContent(), '熄屏')
    await button.click()
    assert.equal(await button.getAttribute('aria-busy'), 'true')
    await first('.display-panel[data-state=off]').waitFor()
    await first('[data-do=wake]:enabled').waitFor()
    assert.match(await report.textContent(), /3 块屏幕已熄灭/)
    assert.equal(await button.textContent(), '唤醒')
    assert.notEqual(await glyph.getAttribute('d'), blankIcon)
    if (width === 390) await shot('07-display')
    await show('lights', theme)
    assert.ok(await button.isEnabled())
    assert.equal(await button.textContent(), '唤醒')
    if (width === 1450) await shot('08-display')
    await button.click()
    assert.ok(await button.isDisabled())
    assert.equal(await button.getAttribute('aria-busy'), 'true')
    await first('[data-do=blank]:enabled').waitFor()
    assert.equal(await button.textContent(), '熄屏')
    assert.match(await report.textContent(), /3 块屏幕亮着/)
    assert.equal(await glyph.getAttribute('d'), blankIcon)
    await show('overview', theme)
    assert.equal(await button.textContent(), '熄屏')
    await show('lights', theme)
    const setDisplay = (state) =>
      page.evaluate((state) => {
        const el = document.querySelector('feng-panel')
        const id = el.config.display.sensor
        const old = el.hass.states
        el.hass = {
          ...el.hass,
          states: {
            ...old,
            [id]: { ...old[id], state, attributes: { screens: 3, lit: state === 'on' ? 3 : 0 } },
          },
        }
      }, state)
    await setDisplay('offline')
    assert.ok(await button.isDisabled())
    assert.equal(await button.textContent(), '离线')
    await setDisplay('on')
    assert.ok(await button.isEnabled())
    assert.equal(await page.locator('.display-panel [role=switch]').count(), 0)
    assert.equal(await page.locator('.lighting .lamp').count(), views.lights.lampIds.length)
  }
  // 同一个模拟灯光应出现在三个入口。状态推送不应重新读取注册表。
  for (const width of [320, 1450]) {
    await page.setViewportSize({ width, height: 844 })
    const result = await page.evaluate(async () => {
      const { views } = await import('/demo/data.js')
      const panel = document.querySelector('feng-panel')
      const entity = 'light.study'
      let reads = 0
      panel.hass = {
        ...panel.hass,
        connection: {},
        states: {
          ...panel.hass.states,
          [entity]: { entity_id: entity, state: 'off', attributes: {} },
        },
        areas: { study: { name: '餐厅' } },
        devices: { demo: { area_id: 'study' } },
        async callWS() {
          reads++
          return [{ entity_id: entity, device_id: 'demo', name: '阅读灯', labels: ['lamp'] }]
        },
      }
      const result = []
      for (const path of ['rooms', 'overview', 'lights']) {
        panel.setConfig({ ...views[path], deviceLabels: { lamp: 'lamp' } })
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const el = panel.shadowRoot.querySelector('button[role=switch][data-key="light.study"]')
        result.push(el?.getAttribute('aria-label'))
        panel.hass = { ...panel.hass }
      }
      return [reads, ...result]
    })
    assert.deepEqual(result, [1, '阅读灯开关', '餐厅阅读灯开关', '餐厅阅读灯开关'])
  }
  // 重置标签测试覆盖的 WebSocket 模拟实现。
  await page.goto('http://preview.test/demo/index.html?page=ops')
  // 定时任务从模型用量卡直接进入，变更仅在预览内存中发生。
  for (const width of [320,390,1450]) {
    await page.setViewportSize({width,height:844})
    await show('ops', width === 390 ? 'light' : 'dark')
    const hm = first('.hm-panel')
    await hm.locator('.hm-tasks:enabled').waitFor()
    assert.equal(await hm.locator('.hm-state').textContent(), '运行中')
    await hm.locator('[data-span=day]').click()
    assert.equal(await hm.locator('[data-value=total]').textContent(), '10,040')
    assert.equal(await hm.locator('[data-cost]').textContent(), '$0.0864')
    assert.equal(await hm.locator('.hm-health').isVisible(), false)
    assert.equal(await page.locator('.game-value:visible').count(), 4)
    await first('.game-panel summary').click()
    assert.equal(await page.locator('.game-value:visible').count(), 8)
    await first('.game-panel summary').click()
    await hm.evaluate(e => {
      const wrap = e.closest('.wrap')
      wrap.scrollTop = 0
      window.scrollTo(0, 0)
    })
    await hm.locator('summary').click()
    assert.match(await hm.locator('.hm-breakdown').textContent(), /Demo Flash/)
    await hm.locator('summary').click()
    if (width === 1450) await shot('15-hermes')
    if (width === 390) await shot('16-hermes')
    await hm.locator('.hm-tasks').click()
    const dlg = first('.hm-dialog[open]')
    await dlg.locator('article').first().waitFor()
    await dlg.locator('[data-action=run]').first().click()
    await page.keyboard.press('Escape')
    await dlg.locator('[data-action=pause]').first().click()
    await dlg.locator('[data-action=resume]').first().click()
    await dlg.locator('.dismiss').click()
    await hm.locator('.hm-add').click()
    await dlg.locator('[name=name]').fill('预览任务')
    await dlg.locator('[name=prompt]').fill('只查询传感器')
    await dlg.locator('[data-type=week]').click()
    await dlg.locator('[data-day="3"]').click()
    await dlg.locator('[data-target=local]').click()
    assert.equal(await dlg.evaluate(node => [...node.querySelectorAll('button,input,textarea,form,.hm-body')].some(
      e => e.clientWidth && e.scrollWidth > e.clientWidth + 2)),false)
    if (width === 390) {
      await dlg.locator('.hm-body').evaluate(e => { e.scrollTop = 0 })
      await shot('17-hermes-editor')
    }
    await dlg.locator('button[type=submit]').click()
    const added = dlg.locator('article').filter({hasText:'预览任务'})
    await added.waitFor()
    assert.match(await added.textContent(), /每周三 08:00/)
    await added.locator('[data-action=update]').click()
    assert.equal(await dlg.locator('textarea').inputValue(),'只查询传感器')
    await dlg.locator('[data-type=interval]').click()
    await dlg.locator('[name=minutes]').fill('90')
    await dlg.locator('[type=submit]').click()
    await added.waitFor()
    assert.match(await added.textContent(), /每 90 分钟/)
    await added.locator('[data-action=delete]').click()
    await first('.confirm-device [value=cancel]').click()
    await added.locator('[data-action=delete]').click()
    await first('.confirm-device [value=accept]').click()
    await added.waitFor({state:'detached'})
    assert.equal(await dlg.locator('article').count(), 1)
    await dlg.locator('.dismiss').click()
  }
  await page.goto('http://preview.test/demo/index.html?page=ops')
  // 切换周期只替换读数。推送时保留折叠状态和焦点，点击打开对应周期的实体。
  for (const width of [320, 390, 1450]) {
    await page.setViewportSize({ width, height: 844 })
    await show('ops', width === 390 ? 'light' : 'dark')
    const period = (key) => first(`[data-do=period][data-key=${key}]`)
    const proxy = first('.proxy [data-flow=rx]')
    await period('day').click()
    assert.equal(await first('.usage summary span').textContent(), '分时明细')
    await first('.usage summary').click()
    for (const [key, rows] of [['week', 4], ['month', 18]]) {
      await period(key).click()
      assert.equal(await period(key).getAttribute('aria-pressed'), 'true')
      assert.equal(await page.locator('.usage details[open] tbody tr').count(), rows)
      assert.equal(await proxy.getAttribute('data-key'), 'sensor.demo_' + key + '_proxy_rx')
    }
    assert.equal(await page.locator('.usage tbody tr:last-child td:last-child').textContent(), '—')
    assert.match(await first('.proxy .flow-note').textContent(), /自 04\/02/)
    assert.equal(await first('.ap-feed .band strong').textContent(), '7 台')
    await first('.usage summary').click()
    await first('.usage').evaluate((el) => el.scrollIntoView({ block: 'start' }))
    if (width === 1450) await shot('13-operations')
    if (width === 390) await shot('14-operations')
    await first('.ap-feed summary').click()
    await first('.pc-feed summary').click()
    assert.equal(await page.locator('.screen-list .feed-row').count(), 3)
    assert.equal(await page.locator('.equipment [data-do=blank]').count(), 1)
    assert.deepEqual(await page.locator('.equipment button,.equipment .feed-row,.usage button').evaluateAll(
      (items) => items.filter((el) => el.scrollWidth > el.clientWidth + 2 ||
        (el.tagName === 'BUTTON' && Math.min(el.offsetWidth, el.offsetHeight) < 44)).map((el) => el.className),
    ), [])
    await proxy.click()
    assert.match(await first('main > .notice').textContent(), /模拟读数/)
    await period('week').focus()
    await page.evaluate(() => {
      const panel = document.querySelector('feng-panel'), states = panel.hass.states
      const old = states['sensor.demo_ops']
      const attrs = { ...old.attributes, pc: { online: false } }
      panel.hass = { ...panel.hass, states: { ...states, 'sensor.demo_ops': { ...old, attributes: attrs } } }
    })
    assert.equal(await first('.pc-feed .feed-status').textContent(), '采集离线')
    assert.equal(await first('.pc-feed .feed-tile strong').textContent(), '—')
    assert.equal(await first('.ap-feed .feed-status').textContent(), '在线')
    assert.equal(await first('.pc-feed details').getAttribute('open'), '')
    assert.equal(await period('week').evaluate((el) => el.matches(':focus')), true)
    await page.goto('http://preview.test/demo/index.html?page=ops')
  }
  await page.evaluate(() => {
    const panel = document.querySelector('feng-panel')
    panel.setConfig({ ...panel.base, operations: undefined })
  })
  assert.equal(await page.locator('.equipment,.usage').count(), 0)
  assert.match(await first('.split h2').textContent(), /今日流量与延迟/)
  await page.goto('http://preview.test/demo/index.html?page=ops')
  for (const width of [320, 390, 1450]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 844 })
    await show('ops', width === 390 ? 'light' : 'dark')
    await first('.ct-entry').click()
    const dialog = first('.ct-dialog[open]')
    await dialog.locator('article').nth(2).waitFor()
    assert.equal(await dialog.locator('article').count(), 3)
    assert.equal(await dialog.locator('article').first().locator('[data-op]:visible').count(), 0)
    assert.match(await dialog.locator('.ct-summary').textContent(), /3 \/ 3/)
    assert.equal(await dialog.evaluate((el) => [el, ...el.querySelectorAll('*')].some(
      n => n.clientWidth && n.scrollWidth > n.clientWidth + 2
    )), false)
    if (process.env.FENGHOME_CAPTURE)
      await page.screenshot({ path: process.env.FENGHOME_CAPTURE + '/containers-' + width + '.png' })
    const game = dialog.locator('article').nth(1)
    await game.locator('.ct-more').click()
    await dialog.locator('.ct-refresh').click()
    assert.equal(await game.locator('dl').isVisible(), true)
    const stop = game.locator('[data-op="stop"]')
    await stop.click()
    await page.keyboard.press('Escape')
    assert.equal(await stop.isVisible(), true)
    await stop.click()
    await first('.confirm-device [value=accept]').click()
    await game.locator('[data-op="start"]').waitFor()
    assert.match(await dialog.locator('.ct-summary').textContent(), /2 \/ 3/)
    await game.locator('[data-op="start"]').click()
    await first('.confirm-device [value=accept]').click()
    await stop.waitFor()
    await game.locator('[data-op="restart"]').click()
    await first('.confirm-device [value=accept]').click()
    await dialog.getByText(/已重启/).waitFor()
    await dialog.locator('.ct-foot button').click()
    await dialog.waitFor({ state: 'hidden' })
  }
  // 读取失败时保留上次读数，但不得继续发送控制命令。
  await first('.ct-entry').click()
  await page.locator('.ct-dialog article').nth(2).waitFor()
  await page.evaluate(() => {
    const panel = document.querySelector('feng-panel')
    const saved = panel.hass.callWS
    panel.hass.callWS = async () => {
      panel.hass.callWS = saved
      throw Error('模拟断线')
    }
  })
  await first('.ct-refresh').click()
  await first('.ct-feedback.failed').waitFor()
  assert.equal(await first('.ct-list [data-op=stop]:visible').isDisabled(), true)
  await first('.ct-refresh').click()
  await first('.ct-list [data-op=stop]:enabled:visible').waitFor()
  await first('.ct-dialog .dismiss').click()
  await page.evaluate(() => {
    const panel = document.querySelector('feng-panel')
    panel.hass = { ...panel.hass, user: { is_admin: false } }
    panel.setConfig(panel.base)
  })
  assert.equal(await page.locator('.ct-entry').count(), 0)
  assert.equal(await page.locator('[data-do=info][data-key="sensor.host_containers"]').count(), 1)
  // 从总览开始模拟实际点击。先验证不发命令的入口，再检查服务的目标和值。
  for (const width of [390, 1450]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('http://preview.test/demo/index.html?page=overview')
    await first('.lamp-switch').waitFor()
    await page.evaluate(() => {
      const panel = document.querySelector('feng-panel')
      const send = panel.hass.callService
      window.requests = []
      panel.hass.callService = function (domain, service, data) {
        window.requests.push({ domain, service, data })
        return send.call(this, domain, service, data)
      }
    })
    const requests = () => page.evaluate(() => window.requests.splice(0))
    const lamp = first('.lamp-switch')
    const original = await lamp.getAttribute('aria-checked')
    await first('.lamp-more').click()
    assert.deepEqual(await requests(), [])
    await lamp.locator('b').click()
    await first('.lamp-switch[aria-checked=false][data-key="switch.main"]:enabled').waitFor()
    const sent = await requests()
    assert.equal(sent.length, 1)
    assert.equal(sent[0].service, 'turn_off')
    assert.equal(sent[0].data.entity_id, 'switch.main')
    await lamp.locator('i').click()
    await first('.lamp-switch[aria-checked=true][data-key="switch.main"]:enabled').waitFor()
    assert.equal(await lamp.getAttribute('aria-checked'), original)
    assert.equal((await requests()).length, 1)
    await first('.lights-off').click()
    await first('.confirm-device [value=cancel]').click()
    assert.deepEqual(await requests(), [])
    await first('.lights-off').click()
    const changeLight = () => page.evaluate(() => {
      const panel = document.querySelector('feng-panel')
      const id = 'switch.mood'
      const s = panel.hass.states[id]
      panel.hass = { ...panel.hass, states: { ...panel.hass.states,
        [id]: { ...s, state: s.state === 'off' ? 'on' : 'off' },
      } }
    })
    await changeLight()
    await first('.confirm-device [value=accept]').click()
    await page.locator('main > .notice').filter({ hasText: /变化/ }).waitFor()
    assert.deepEqual(await requests(), [])
    await changeLight()
    await first('.lights-off').click()
    await first('.confirm-device [value=accept]').click()
    await first('.lights-off:disabled').waitFor()
    const group = await requests()
    assert.deepEqual(group.map((r) => r.data.entity_id).sort(), ['switch.main', 'switch.reading'])
    assert.ok(group.every((r) => r.service === 'turn_off'))
    const setpoint = first('.ac-setpoint')
    const warmer = first('[data-do=warmer]')
    // 连点三次，最终只应发一次调温请求。
    await warmer.click({ clickCount: 3 })
    assert.match(await setpoint.textContent(), /24.5/)
    await page.waitForFunction(() => window.requests.some((r) => r.service === 'set_temperature'))
    assert.match(await setpoint.textContent(), /24.5/)
    await first('.ac-setpoint:enabled').waitFor()
    assert.deepEqual((await requests()).map((r) => r.data.temperature), [24.5])
    await setpoint.click()
    const currentTemp = first('.temperatures [aria-pressed=true]')
    assert.equal(await currentTemp.innerText(), '24.5°')
    if (width === 390) await shot('12-setpoint')
    await currentTemp.press('ArrowRight')
    await page.keyboard.press('Enter')
    await first('.ac-setpoint:enabled').waitFor()
    assert.deepEqual((await requests()).map((r) => r.data.temperature), [25])
    await setpoint.click()
    await page.getByRole('button', { name: '21°', exact: true }).click()
    await first('.ac-setpoint:enabled').waitFor()
    assert.deepEqual((await requests()).map((r) => r.data.temperature), [21])
    await warmer.click()
    await page.evaluate(() => {
      const panel = document.querySelector('feng-panel')
      const id = 'climate.living'
      const state = panel.hass.states[id]
      panel.hass = { ...panel.hass, states: { ...panel.hass.states,
        [id]: { ...state, attributes: { ...state.attributes, temperature: 22 } },
      } }
    })
    await first('.ac-setpoint:enabled').waitFor()
    assert.match(await setpoint.textContent(), /22/)
    assert.deepEqual(await requests(), [])
    await first('.room-grid .room-1').scrollIntoViewIfNeeded()
    const top = () => first('.wrap').evaluate((el) => Math.round(el.scrollTop))
    const offset = await top()
    await first('.room-grid .room-1').click()
    await first('.room-tabs').waitFor()
    const active = page.locator('.room-panel:visible')
    assert.equal(await active.count(), 1)
    assert.equal(await active.getAttribute('aria-label'), '次卧')
    await first('[data-do=room-filter][data-key="0"]').click()
    assert.equal(await active.getAttribute('aria-label'), '客厅')
    assert.equal(new URL(page.url()).searchParams.get('room'), '0')
    await first('[data-do=room-filter][data-key=""]').click()
    assert.equal(await active.count(), views.rooms.rooms.length)
    await page.goBack()
    await first('.home-lamps').waitFor()
    if (width === 390) {
      assert.ok(offset > 0)
      await page.waitForFunction((y) =>
        Math.abs(document.querySelector('feng-panel').shadowRoot.querySelector('.wrap').scrollTop - y) < 2,
      offset)
      await first('feng-panel nav [aria-current=page]').click()
      assert.equal(await top(), 0)
    }
  }
  assert.deepEqual(errors, [])
  console.log(count + ' 组布局检查和两档宽度的交互检查通过')
} finally {
  await browser.close()
}
