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
