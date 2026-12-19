# FengHome

给 Home Assistant 用的中文家庭面板。总览、房间、灯光、厨房、环境、电池、运维、独立的[自动化页](#自动化侧栏)和 [Codex 页面](#codex-会话与用量)共用一套控件。点灯名或电源直接切换灯光，点「…」看详情。其他设备的名称和开关分开，调档位时只显示设备支持的选项。面板使用 HA 当前登录会话，生产环境无需 Node.js 或第三方前端框架。

[设计规范](.agents/skills/fenghome-design/references/design.md) · [设计技能](.agents/skills/fenghome-design/SKILL.md) · [设备接入](#给已有房间加设备) · [显示器控制](#显示器控制) · [Hermes 助手](#hermes-助手) · [游戏服状态](#游戏服状态) · [本地预览](#本地预览)

![桌面深色房间页，设备较多的房间排在第一行](docs/01-rooms.png)

| 手机选模式 | 关闭插座前确认 | 电池状态 |
| --- | --- | --- |
| <img src="docs/02-mode.png" width="240" alt="浅色模式下从底部选择空调运行模式"> | <img src="docs/03-confirm.png" width="240" alt="确认断电前显示功率和后果，默认取消"> | <img src="docs/04-batteries.png" width="240" alt="电池页标出低电量并按电量排序"> |

图片均来自模拟家庭。图 1 的温湿度读数各自打开历史。图 2 把模式选择和电源分开。图 3 让用户在断电之前看到功率。图 4 用文字和颜色提示低电量。外观提供雾蓝、紫藤、琥珀、岩灰四种强调色，明暗偏好只保存在当前浏览器和当前站点。

## 常用操作

| 总览直接控制 | 选择空调温度 |
| --- | --- |
| <img src="docs/11-overview.png" width="280" alt="手机首页的灯光与空调操作区"> | <img src="docs/12-setpoint.png" width="280" alt="选中设备实际支持的目标温度"> |

- 灯光、显示器和空调放在房间列表前。点「全关」会先列出亮灯名单，确认后再关闭。名单变化时需重新选择。
- 空调可点温度直接选值，也可连续点加减，短暂停手后提交最终值。关机时选择运行模式即可开机。
- 点击房间卡片打开对应房间，顶部切换房间或回到「全部」。手机从房间返回总览时恢复原来的滚动位置，重复点当前底栏可回到顶部。

## 给已有房间加设备

面板已绑定 HA 标签时，新增常用设备无需重新部署脚本。

1. 在 Home Assistant 完成设备接入。把它分配到和面板同名的区域，例如「餐厅」。实体单独设置的区域优先。
2. 打开 **设置 → 设备与服务 → 实体**。找到要展示的单个实体，点齿轮，添加下表中的一个标签并保存。一个多功能设备可以给不同实体分配不同标签。
3. 整页刷新面板。检查房间、摘要和具体控件。标签冲突或配置不完整时，展开「设备配置提示」。移除标签再刷新可撤下动态卡片，设备仍留在 HA。

| 给哪个实体打标签 | 标签名 | 会出现在哪里 |
| --- | --- | --- |
| 灯的 `light` 或专门控制灯的 `switch` | FengHome 灯光 | 总览、房间、灯光及亮灯统计 |
| 插座的 `switch` | FengHome 插座 | 房间，关闭前确认。同一设备恰有一个可见功率传感器时显示功率 |
| `sensor`、`binary_sensor`、`event`、`climate`、`switch`、`select` | FengHome 房间 | 读数点开详情，开关关闭前确认，空调也加入总览 |
| 单位为 `%` 的电量 `sensor` | FengHome 电池 | 电池页和总览最低电量 |

例如新增带电池的窗磁，把开关状态实体标为「FengHome 房间」，电量实体标为「FengHome 电池」。不要把插座或摄像机当灯标记。标签只控制面板呈现，不改变 HA 权限、自动化或语音助手的暴露范围。

每个连接缓存一次标签索引。禁用和隐藏的实体会跳过。固定配置由原卡片维护，`devicePinned` 中的实体忽略增量清单和标签。新房间、专用冰箱、视频流及新的设备类型需要单独配置。温湿度传感器作为普通读数添加时，房间顶部的主读数仍由 `temp` 和 `humidity` 指定。

## 本地预览

准备 Node.js 22 或更新版本、npm、Python 3，在仓库根目录运行以下命令。

```sh
npm ci
npm run demo
```

打开 [本地演示](http://127.0.0.1:5173/demo/)。模拟开关只修改页面内存，刷新恢复初始值。历史图、助手及设备详情是演示占位，未接入真实视频。预览服务只监听本机，服务目录为仓库根目录。私有配置建议放在仓库外。

## 接到自己的 HA

1. 保留原有仪表盘配置和资源路径。在 HA 配置目录的 `www/fenghome/r18/` 下放入以下十二个文件，保持相对路径。这个静态目录只放通用脚本。
2. 在仪表盘资源中注册 `/local/fenghome/r18/feng.js`，类型选 JavaScript 模块。升级时将整组模块放入新的版本目录后更新入口，避免混用缓存。
3. 创建路径为 `home-rooms` 的面板。以下是单个房间视图的起点。先替换温湿度实体、区域名称及标签 ID。标签在 HA 中创建，`deviceLabels` 里填实际 label_id，示例 ID 仅作占位。
4. 完整导航使用下方列出的七个视图。每个视图采用 panel 布局并仅放一张 `custom:feng-panel` 卡片。其他仪表盘路径需给每张卡片设置相同的 `dashboard`。保存并整页刷新。只有一个视图时，尚未创建的导航目标不可用。

```text
art.js  automations.js  codex.js  containers.js  controls.js  devices.js  feng.js  hermes.js  metrics.js  picker.js  style.js  tokens.js
```

```yaml
views:
  - title: 房间
    path: rooms
    type: panel
    cards:
      - type: custom:feng-panel
        path: rooms
        dashboard: /home-rooms
        lampIds: []
        deviceLabels:
          lamp: demo_lamp
          room: demo_room
          outlet: demo_outlet
          battery: demo_battery
        rooms:
          - index: 0
            title: 餐厅
            temp: sensor.dining_temperature
            humidity: sensor.dining_humidity
            lamps: []
            controls: []
```

[模拟数据](demo/data.js) 中的 `views` 给出各页的卡片配置形状。将实体替换为自己的设备，保持房间编号稳定。真实设备配置保留在本地。不要公开 HA 的配置导出、备份、凭据、摄像机地址和真实截图。

| path | 主要配置 |
| --- | --- |
| overview | rooms、lights、climate、batteries、activity、system、weather、camera、backup、assist，可选 greetingName 和 fridge |
| rooms | rooms、lampIds，可选 powerMeters、fridge |
| lights | groups、lampIds |
| camera | groups，可选 fridge。原生视频卡片放在本页 |
| environment | rooms、groups，按需放入 HA 历史图 |
| batteries | batteries，使用 name 和 entity |
| ops | groups、metricPrefix、hostName、hostDescription。指标定义见 [metrics.js](metrics.js)，需要自行提供相应传感器 |

跨页同步需要在 overview、rooms、lights 和 batteries 四张卡片使用同一份 `deviceLabels`，并给没有 rooms 的卡片配置 `deviceRooms` 区域名称数组。用 `devicePinned` 实体 ID 数组保护已固定的控件。单独配置的插座应带 `guard: socket`。摄像机、存储和录像的保护规则见[设计规范](.agents/skills/fenghome-design/references/design.md)。

## 容器管理

运维页原有的「运行容器」可选接入[宿主机管理服务](server/README.md)。管理员点击后查看容器状态、CPU、内存、运行时长及详情，按授权启动、停止和重启。弹窗保留数量历史，手机上主机详情折叠时也能看到管理入口。未安装集成或没有管理员权限时点击仍打开历史。预览环境仅在内存里模拟容器操作。

## Hermes 助手

![Hermes 密钥花费和用量](docs/15-hermes.png)

| 手机用量 | 新建任务 |
| --- | --- |
| <img src="docs/16-hermes.png" width="270" alt="用量周期和密钥花费"> | <img src="docs/17-hermes-editor.png" width="270" alt="按周设置定时任务"> |

在运维卡片上设置 `hermes: true`，并按[宿主机接入说明](server/README.md#hermes)更新管理员接口。未配置时隐藏。页面只在可见时刷新，数据来自本机，不需要向浏览器分发模型密钥。

- 卡片默认展示累计花费、总 Token 和调用次数。点击周期切换到今日、本周或本月。展开详情查看模型分布、缓存、微信连接和调度器状态。离线或异常直接显示在标题旁。
- 花费按 New API 密钥的实际扣费计算，单位为美元，含使用这把密钥的测试和其他请求。Token 和调用次数来自 Hermes 本地记录，按会话开始日期归类，含辅助调用。两者统计范围可能不同。缺少完整的费用记录时显示横线。
- 「+」直接新建任务。「定时任务」里可以编辑、暂停、恢复、立即运行和删除。支持单次、每天、每周、周一至周五、分钟间隔和自定义 Cron。新任务按新加坡时间运行，结果可发往已绑定的微信或仅本地留存。立即运行和删除前需确认，提交执行后可以刷新查看最近结果。

## 网络流量、无线 AP 和电脑

![运维页的周期切换、无线 AP、电脑和显示器操作](docs/13-operations.png)

<details>
<summary>手机上的运维页</summary>

<img src="docs/14-operations.png" width="280" alt="本月宽带和代理估算，分开显示下载、上传和采集起点">
</details>

在已有运维卡片上增加以下字段。省略 operations 时仍显示原来的今日流量与延迟。显示器操作可选，引用和总览相同的 [display 配置](#显示器控制)。

```yaml
operations:
  prefix: sensor.demo_
```

前端只读 HA 中已有的指标。采集器和认证配置留在设备上。示例见 [demo/data.js](demo/data.js)。按上面的前缀，聚合实体为 `sensor.demo_ops`，状态为 Unix 秒，属性如下。

| 属性 | 内容 |
| --- | --- |
| day、week、month | 当地自然日、从周一开始的本周、本月。每项包含 wan、proxy 和 series。wan 包含全部宽带流量，不能再加上 proxy |
| wan、proxy | rx、tx 为本期下载和上传字节，last 为最近采样时间戳。可用 since 标记起点，gap 表示有缺口。代理按节点收发估算，含加密等协议开销与测速，节点变动可能漏计 |
| series | 每行依次是时间标签、宽带下载、宽带上传、代理下载和代理上传。今日按小时，周和月按日，从早到晚，缺测用 null |
| ap | online、ping、temp、ram、load、uptime，双频数据 wifi24 和 wifi5 包含连接数、信号、信道宽度与忙碌比例 |
| pc | online、CPU 与 GPU 占用和温度、硬盘、内存、网卡速率及 screens 列表。桌面会话断开时只报告采集离线 |

各方向的历史实体按「周期_来源_方向」拼接，例如 `sensor.demo_week_proxy_rx`。设备指标按 pc_、ap_、ap_24_ 和 ap_5_ 加指标名拼接。180 秒未更新的读数显示过期。点击周期、明细、读数都不会执行设备命令。

## 游戏服状态

[手机预览](docs/09-server.png) · [桌面预览](docs/10-server.png)

在运维页的 `custom:feng-panel` 卡片上配置可选的 minecraft 字段。点服务器地址复制，点数值查看历史。展开「性能详情」查看堆内存、CPU、响应时间和运行时长。未配置时隐藏整个区块。

```yaml
minecraft:
  prefix: sensor.demo_mc_
  address: play.example.org
```

所有读数来自 HA。示例使用模拟数据，真实环境需自行采集。以下字段名加上同一前缀即为实体 ID。

| 后缀 | 含义 |
| --- | --- |
| telemetry | 状态为 Unix 时间戳，单位秒。属性 slots 为人数上限，version 为版本说明 |
| status | online 有人、idle 空闲、offline 服务不可达。采样超过 120 秒时标记数据过期 |
| players、tps、mspt | 在线人数、每秒刻数、每刻平均耗时（毫秒） |
| mem、heap | 容器内存、JVM 堆占用，输入单位 MiB，页面换算成 GiB |
| cpu、uptime、ping | 占用 CPU 配额的百分比、运行秒数、本机服务器列表请求耗时（毫秒） |

空服显示 0 人。离线、过期或未采集的读数用横线占位。本机响应只衡量采集端到服务端的耗时，外网玩家的延迟取决于各自的网络。前端无需游戏账号或控制台凭据。

## 显示器控制

[手机总览](docs/07-display.png) · [桌面灯光页](docs/08-display.png)

总览和灯光页共用一张显示器卡片。亮屏时点「熄屏」，熄屏后点「唤醒」，也可用本机键鼠恢复画面。等待传感器回报或桌面离线时按钮禁用。显示器不参与灯具计数。

在 overview 和 lights 的卡片配置里分别加入相同的 display 字段。以下为模拟实体，省略 display 可隐藏卡片。

```yaml
display:
  name: 电脑显示器
  sensor: sensor.desk_displays
  button: button.desk_blank
  wake_button: button.desk_wake
```

- sensor 上报 `on` 表示至少一块屏幕亮着，`off` 表示全部熄灭。可选的整数属性 screens 和 lit 指示连接数和亮屏数。其他状态按离线显示。
- button 绑定熄屏按钮，wake_button 绑定独立的唤醒按钮。两者都使用 `button.press`，执行后应刷新 sensor。按钮本身的状态是按下时间，首次使用前可能为 unknown。
- 只配置 button 时，熄屏后保留键鼠唤醒提示。唤醒按钮缺失、不可用或与熄屏按钮重复时，面板不会调用它。
- 电脑端需要单独的显示控制服务。以 Niri 桌面为例，分别调用 `niri msg action power-off-monitors` 和 `niri msg action power-on-monitors`，再读取连接中显示器的 DPMS 状态。不要绑定插座、系统关机或休眠动作。仓库只提供面板与模拟设备。

## Codex 会话与用量

[桌面预览](docs/19-codex.png) · [手机预览](docs/18-codex.png) · [渠道对比](docs/21-codex-channels.png) · [手机渠道卡片](docs/20-codex-channels.png) · [本地演示](http://127.0.0.1:5173/demo/?page=codex)

创建单独的管理员仪表盘，路径用 `home-codex`，图标用 `mdi:console`，开启侧边栏显示。将下方内容作为仪表盘配置。在主面板的运维卡片上加入 `codex: /home-codex/live` 可显示直达入口，手机主导航继续使用原有七项。接口和采集要求见[服务器说明](server/README.md#codex-只读接口)。

```yaml
views:
  - title: Codex
    path: live
    type: panel
    cards:
      - type: custom:feng-panel
        path: codex
        dashboard: /home-rooms
```

- 首屏区分运行、待回复、疑似卡住和官方额度。直连监测覆盖各渠道，告警区分等待首个响应和响应流停滞。近期会话直接显示渠道和模型，疑似卡住的会话置顶，筛选「只看进行中」时仍保留。
- 「当前会话」里可点整行「自动停止并继续」。开启后，桌面监测器只对停滞 5 分钟的主会话自动尝试一次。子任务停滞时仍会告警，请在父会话处理。开关读取 HA 的 `input_boolean.codex_auto_resume`，需在 HA 中创建该辅助元素并配置桌面监测和通知服务。开关缺失时禁用，电脑离线时仍能关闭自动处理。
- 在「需要关注」里核对会话，点一次「停止并继续」即提交操作，只停止该轮并在原会话继续。也可从 HA 手机通知操作。无法远程处理的会话会提示在桌面处理。
- 「已提交」表示 HA 已接收请求，实际结果请查看通知和会话状态。面板通过 `feng_codex_continue` 事件只发送该条告警的编号，服务端负责核对用户及当前会话。演示页使用虚构编号和模拟回执，不连接 HA。
- 在「使用情况」切换今日、本周、本月或累计，「渠道表现」和模型分布同步切换。近 14 天趋势保持不变，可在图上滑动或按方向键查看某天。用量明细里有活跃会话数、采样次数和有效测速条数。输入已含缓存，输出已含推理。
- 「渠道表现」按 Codex 使用的提供商入口比较四项指标。点渠道整行，可看观测起点、样本数、未缓存输入、周期内最近最多 10 条有效正文的速度、成功请求平均耗时和重试情况。手机端每个渠道分两列显示。
- 首 Token 延迟取客户端从发起请求到首段可见正文开始的平均时间，包含正文前的思考。正文速度用正文 Token 总数除以正文输出总秒数，只计有完整计数、持续至少半秒的回复。
- 缓存命中率用命中的 Token 数除以上报了缓存量的输入 Token 数，未缓存输入也只统计这一部分。超时率按观测到的请求中连续 120 秒无进展或明确超时的比例计算。重试率按触发重试的请求占比计算，重新发起的请求单独计数。没有观测的历史请求不计入这两个比例。
- 展开「近期会话」可查看最近一次可测速回复的时间、首 Token 延迟、正文速度和缓存命中率。只展示能对应到同一次请求的数据。缺失项显示「—」，不沿用其他请求的读数。
- 官方额度由桌面缓存提供，按窗口展示实际剩余比例。本机用量汇总所有渠道，扣费仅统计枫莹 API 密钥。周期账单覆盖不足时明确标注累计，密钥不限额时不推断账户余额。快照离线、统计过期或读数缺失时不补零。

## 自动化侧栏

[桌面预览](docs/05-automations.png) · [手机预览](docs/06-automations.png) · [本地模拟](http://127.0.0.1:5173/demo/?page=automations)

单独创建一个名为「自动化」的仪表盘，例如使用路径 `home-automations`，图标 `mdi:robot-outline`。选中侧边栏显示和仅管理员可见。在新仪表盘内使用以下配置，主面板的七个视图保持原样。按需将 `dashboard` 改成主面板的路径。

```yaml
views:
  - title: 自动化
    type: panel
    path: rules
    cards:
      - type: custom:feng-panel
        path: automations
        dashboard: /home-rooms
        groups:
          - title: 灯光联动
            prefix: "照明 ·"
            icon: mdi:lightbulb-outline
          - title: 日常提醒
            prefix: "提醒 ·"
            icon: mdi:bell-outline
```

- 列表从 HA 当前可见的 `automation.*` 实体生成。按名称前缀匹配首个分组，未匹配的归入「其他自动化」。不设置 groups 时全部显示在一起。新建或重命名规则后，列表随 HA 状态更新。
- 点名称查看详情，开关控制启用状态。停用需要确认，正在执行的动作可能中止。列表不提供直接运行操作。
- 「上次触发」读取实体的 last_triggered，按 HA 时区显示。没有记录时仍可检查原生追踪。已启用不代表正在执行，也不代表上次执行成功。
- 管理员可新建、管理规则。带可用编辑 ID 的条目还可直接跳转到 HA 的编辑和追踪页。搜索支持分组、名称和实体 ID，可同时按状态过滤。

## 可选的批量清单

没有标签管理权限或需要固定名称、手工指定功率来源时，可以在本地维护一个 JSON 数组。以下为示例 `devices.json`。同一实体只选择一种接入方式。

```json
[
  {"kind":"lamp","room":"餐厅","name":"吊灯","entity":"light.dining"},
  {"kind":"outlet","room":"餐厅","name":"插座","entity":"switch.dining","power":"sensor.dining_watts"},
  {"kind":"room","room":"餐厅","name":"窗户","entity":"binary_sensor.window"},
  {"kind":"battery","room":"餐厅","name":"窗磁","entity":"sensor.window_battery"}
]
```

```sh
node catalog.mjs ../private/dashboard.json ../private/devices.json ../private/next.json
```

输入是含 views 数组的仪表盘 JSON。脚本校验房间、实体类型和重复项，替换四个相关视图的增量清单，拒绝覆盖已存在的输出文件。实际单位和设备状态由面板在 HA 内校验。脚本不联网。对照差异后通过 HA 仪表盘编辑入口应用，避免直接编辑运行中的存储文件。`migrate.mjs` 仅用于匹配旧版 feng-house 结构的配置。

## 设计和验证

项目技能位于 [当前仓库的 .agents/skills/fenghome-design](.agents/skills/fenghome-design/SKILL.md)。在支持技能的工作区可调用 `$fenghome-design`。新增控件先查 [tokens.js](tokens.js) 和 [设计规范](.agents/skills/fenghome-design/references/design.md)，再补模拟设备和测试。

```sh
npm test
python3 -B server/test_bridge.py
npx playwright install chromium
npm run test:ui
npm run screenshots
```

可用环境变量 `FENGHOME_BROWSER` 指定已有 Chromium 内核浏览器的可执行文件。UI 检查覆盖 9 页 × 13 个宽度，另测两档宽度的菜单、取消、空调步进、主题、标签接入、显示器熄屏、唤醒与离线、跨页同步、自动化筛选与停用确认。模拟器不能代替真实设备回报、HA 原生卡片和手机 WebView 验收。
