# 可选的容器管理

适用于 Home Assistant Container 与 Docker Engine 同机的 Linux 主机，需要 systemd、cgroup v2、Python 3.11+ 和 Docker CLI。面板在管理员打开弹窗时查询运行中和已停止的容器，每 10 秒更新。切到后台或关闭后停止轮询。CPU 按单核为 100% 计算，内存扣除非活跃文件缓存。进程不可读时保留空值。

## 权限与部署

管理员通过 HA 自身的 WebSocket 调用 `feng_containers/list` 与 `feng_containers/control`。本机 Unix 套接字只接收有限的操作。HA 无需挂载 Docker 控制套接字，也不用向外开放额外端口。容器名、镜像、状态等运行数据只经管理员接口返回，请勿把主机策略放在 www 目录或提交到仓库。

宿主机控制程序有管理 Docker 的权限。只把可信的程序和策略交给它，文件由 root 管理。保持默认套接字权限 0600。默认假设 HA 在容器里以 root 身份运行，配置目录挂载在 /config，宿主机目录为 /opt/homeassistant/config。路径不同请修改 socket 单元。其他运行用户需要核对实际 UID，保持套接字仅该用户可访问。

1. 在宿主机将 `bridge.py` 安装到 `/usr/local/lib/feng-containers/bridge.py`，将两个 systemd 单元放到 `/etc/systemd/system/`。
2. 在宿主机创建 `/etc/feng-containers.json`，权限 0600。空对象 `{}` 表示全部只读。对照下面的虚构样例填入 Docker 容器名及 Compose 标签。只有名称、项目和服务全部匹配并显式设置 `manage` 才可操作。为 HA 自身使用 `kind: home`。
3. 执行 `systemctl daemon-reload` 和 `systemctl enable --now feng-containers.socket`。通过 systemd 按连接启动控制程序，无需另起 Web 服务。
4. 将 `custom_components/feng_containers` 放到 HA 配置的 custom_components 目录，在 configuration.yaml 顶层添加 `feng_containers:`，检查配置后重启 HA。按[面板说明](../README.md#接到自己的-ha)发布静态模块。保留运维页的容器数量传感器。
5. 使用管理员账号点击运维页「运行容器」。先用可丢弃的容器测试三种操作和确认取消。卸载时先去掉 HA 集成并重启，再停用 socket、移除程序和策略。

```json
{
  "example-hub": {"project": "example", "service": "hub", "title": "家庭中枢", "kind": "home"},
  "example-sandbox-1": {"project": "example", "service": "sandbox", "title": "游戏服", "kind": "game", "manage": true},
  "example-video-1": {"project": "example", "service": "video", "title": "视频转流", "kind": "camera", "manage": true}
}
```

## 操作边界

- `game` 仅适用于本机 127.0.0.1 的 Java 版默认端口 25565。停止或重启前立即查询人数，玩家在线或查询失败时拒绝。该检查无法阻止查询后恰好有玩家加入。
- 所有动作二次确认，后端以容器 ID 和状态版本校验目标，拒绝旧请求，同一时刻只处理一次写操作。Docker 使用容器原本的停止超时。返回运行中只代表容器进程启动，应用就绪情况请看业务状态。
- 不提供删除、重建、镜像拉取、执行命令、读取环境变量及原始日志。HA 非管理员只能使用原来的数量历史。
- `python3 -B server/test_bridge.py` 运行模拟测试，不触碰真实容器。修改服务程序后还应测试 socket 激活权限、操作锁目录与 HA 管理员鉴权。

## Hermes

使用同一套管理员 WebSocket 和 Unix 套接字。已验证 Hermes Agent 1.0.6 官方 Docker 镜像，使用默认的容器用户 10000、本机 API 端口和持久化目录。任务管理依赖容器内的 API 服务及其认证，外部无需映射端口。

1. 一起安装当前版本的 `bridge.py`、`hermes.py` 和 HA 自定义集成。将前两个文件安装在 `/usr/local/lib/feng-containers/`，归 root 所有，权限 0600。校验配置并重启 HA。
2. 在 `/etc/feng-containers.json` 加入唯一的 Hermes 规则，实际名称和 Compose 标签须一致。示例为 `"assistant-gateway-1": {"project":"assistant","service":"gateway","kind":"hermes","title":"Hermes","billing":true}`。仅授予任务管理能力无需启用容器的 manage。管理员接口只接受预定义操作，调用容器中的固定脚本和回环 API，请求通过标准输入传递。任务列表不含提示词，编辑时仅取指定任务的内容。脚本类任务不开放文本编辑。
3. 可选接入 New API 扣费。将 `billing.py` 装到同一程序目录，将 `feng-billing.service` 和 `feng-billing.timer` 装到 systemd 系统单元目录。在 root 管理的 `/etc/feng-billing.conf` 设置 `NEW_API_HOST=api.example.org`，要求与本机 Hermes 的 HTTPS 模型接口完全匹配。采集器从 `/opt/hermes/data/.env` 读取 OPENAI_BASE_URL 和 OPENAI_API_KEY。其他目录结构请同步修改采集器。执行 `systemctl daemon-reload` 和 `systemctl enable --now feng-billing.timer`。不启用时省略 billing 字段和这一步。
4. 配额按服务端公布的美元换算单位折算。周期切换时从密钥明细确定基线，之后用累计扣费减基线。未覆盖周期起点、采集超过三分钟、币种不支持时留空。统计文件位于 `/var/lib/feng-billing/usage.json`。不会向浏览器返回凭据、原始请求明细或对话。
5. 在仓库根运行 `python3 -B -m unittest discover -s server`。实机测试只用将来执行、仅本地留存的临时任务，核对暂停、修改、恢复、删除和旧版本拒绝。真正的立即运行可能消耗模型额度、控制设备或发送消息。

## Codex 只读接口

安装同目录的 `codex.py` 和新版 `bridge.py`，更新 `feng_containers` 组件后重启 Home Assistant。管理员命令 `feng_containers/codex` 只接受空参数，通过现有私有套接字读取 `/run/feng-codex/summary.json`。不提供对话正文、凭据、修改会话或任意文件访问。没有采集端时返回离线。

桌面采集和传输另行部署。宿主机将授权来源的快照以 0600 权限原子替换，使用内存盘，字段见 [codex.py](codex.py) 与[模拟数据](../demo/codex.js)。

- `clock` 和 `received` 分别为采集和接收时的 Unix 秒。任一超过 60 秒，接口返回离线。桌面、用量、额度和消费的采集频率可独立设置。
- `activity` 包含汇总数字与最多十二条脱敏会话。使用稳定的短标识关联刷新前后的行，不传原始会话标识。停流信息放在 `alerts`。只有 `managed` 为真且告警编号是 24 位小写十六进制的条目才能显示操作按钮。页面通过 HA 管理员事件 `feng_codex_continue` 仅提交该条告警的 `id`。另行部署的通知服务须验证发出事件的用户、告警有效性和权限，再由桌面复核轮次。
- 「自动停止并继续」由 HA 辅助元素 `input_boolean.codex_auto_resume` 控制。桌面控制接口与手机端开关订阅均可用时，快照上报 `auto_ready`。当前版本的 `auto_workers` 固定为假。带有 `worker` 标记的子代理告警只提示在父会话处理，禁止向其签发可操作的告警编号。
- `quota.windows` 只包含窗口秒数、已用百分比和重置时刻。`usage.periods` 和 `spend.amounts` 使用 day、week、month、all。各周期的美元费用只有覆盖完整时才应提供。来源记录有缺口时用 null 表示。

### 渠道与会话样本

每个统计周期的 `channels` 最多返回 64 个渠道。每项按 `provider` 短标识区分。缺失的观测值保留为 `null`，实测的零值保留为 0。样本数为零时，相关比率和均值留空。

| 指标 | 计算口径 |
|---|---|
| 正文输出速度 | 用 `timed_output` 除以 `timed_ms / 1000`，`timed_calls` 为有效样本数。最近最多 10 个有效样本使用 `last10_output`、`last10_ms`、`last10_calls`。 |
| 缓存命中率 | 用 `cached` 除以 `cache_input`。分母只累计有缓存报告的输入，`input` 仍统计全部输入。周期总览和各模型同样使用这一口径。 |
| 首 Token 延迟 | 从发起请求到首次可见正文开始，含此前的思考等待。用毫秒合计 `ttft_ms` 除以样本数 `ttft_calls`。 |
| 请求耗时 | 用毫秒合计 `elapsed_ms` 除以完成样本数 `elapsed_calls`。 |
| 超时率和重试率 | `timeouts` 和 `retries` 分别表示超时和发生过重试的请求数，分母均为有观测记录的 `requests`。`observed_since` 为观测起点的 Unix 秒。 |

会话明细只在 `paired` 为布尔值 `true` 时返回同一次请求的正文计数和时长（`last_output`、`last_ms`）、输入和缓存（`last_input`、`last_cached`）、首 Token 延迟（`last_ttft_ms`）和采样时间（`sample_at`）。旧快照缺少配对标记时，这组数值全部留空，其他会话信息仍可用。
