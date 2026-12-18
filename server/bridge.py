"""由 systemd 的私有 Unix 套接字按请求启动，只输出面板需要的数据。"""
import fcntl
import hashlib
import json
import re
import socket
import struct
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

POLICY = Path('/etc/feng-containers.json')
LOCK = '/run/feng-containers/control.lock'
FORMAT = '\t'.join([
    '{{.Id}}', '{{.Name}}', '{{.State.Status}}', '{{.State.StartedAt}}',
    '{{.State.FinishedAt}}', '{{.State.Pid}}', '{{.RestartCount}}',
    '{{.HostConfig.Memory}}', '{{.HostConfig.NanoCpus}}', '{{.Config.Image}}',
    '{{with index .State "Health"}}{{.Status}}{{end}}',
    '{{index .Config.Labels "com.docker.compose.project"}}',
    '{{index .Config.Labels "com.docker.compose.service"}}',
])


class Refused(Exception):
    pass


def docker(*args, timeout=6):
    return subprocess.check_output(
        ['/usr/bin/docker', *args], timeout=timeout, text=True, stderr=subprocess.DEVNULL
    )


def inventory():
    ids = docker('ps', '-aq', '--no-trunc').split()
    if not ids:
        return []
    if len(ids) > 128 or not all(re.fullmatch('[0-9a-f]{64}', i) for i in ids):
        raise Refused('inventory')
    rows = []
    for line in docker('inspect', '--type', 'container', '--format', FORMAT, *ids).splitlines():
        cid, name, state, started, ended, pid, restarts, memory, cpus, image, health, project, service = line.split('\t')
        revision = hashlib.sha256(repr((cid, state, started, ended, restarts)).encode()).hexdigest()[:24]
        rows.append(dict(
            cid=cid, name=name.lstrip('/'), state=state, revision=revision, pid=int(pid),
            started=started, restarts=int(restarts), memory_limit=int(memory) or None,
            cores=int(cpus)/1e9 or None, image=image.split('@')[0], health=health,
            project=project, service=service,
        ))
    return rows


def match(row, policy):
    rule = policy.get(row['name'], {})
    if (not row['project'] or not row['service'] or
            (row['project'], row['service']) != (rule.get('project'), rule.get('service'))):
        return {}
    return rule


def actions(row, rule):
    if not rule.get('manage') or rule.get('kind') == 'home' or row['service'] == 'homeassistant':
        return []
    if row['state'] == 'running':
        return ['restart', 'stop']
    return ['start'] if row['state'] in ('exited', 'created') else []


def sample(row):
    if not row['pid'] or row['state'] != 'running':
        return None
    try:
        path = Path('/proc', str(row['pid']), 'cgroup').read_text().strip().split('::')[-1]
        if row['cid'] not in path or '..' in path.split('/'):
            return None
        group = Path('/sys/fs/cgroup') / path.lstrip('/')
        cpu = int(dict(l.split() for l in (group/'cpu.stat').read_text().splitlines())['usage_usec'])
        memory = int((group/'memory.current').read_text())
        cache = next(int(l.split()[1]) for l in (group/'memory.stat').read_text().splitlines()
                     if l.startswith('inactive_file '))
        return time.monotonic(), cpu, max(memory - cache, 0)
    except (OSError, KeyError, StopIteration, ValueError):
        return None


def snapshot(rows, policy):
    before = [sample(row) for row in rows]
    if any(before):
        time.sleep(.25)
    items = []
    for row, prev in zip(rows, before):
        rule = match(row, policy)
        item = {key: row[key] for key in ('name', 'state', 'revision', 'image', 'restarts', 'memory_limit', 'cores', 'health')}
        item.update(title=rule.get('title', row['name']), kind=rule.get('kind', 'other'),
                    actions=actions(row, rule), cpu=None, memory=None, uptime=None)
        current = sample(row)
        if current and prev and current[1] >= prev[1]:
            item['cpu'] = round((current[1]-prev[1]) / (current[0]-prev[0]) / 10000, 1)
            item['memory'] = current[2]
        if row['state'] == 'running':
            item['uptime'] = max(0, int(time.time() - datetime.fromisoformat(row['started']).timestamp()))
        items.append(item)
    order = list(policy)
    return sorted(items, key=lambda it: (order.index(it['name']) if it['name'] in policy else len(order), it['name']))


def minecraft_empty():
    """停服前通过本机游戏协议核对当前在线人数，不能使用轮询快照。"""
    def read_varint(f):
        n = 0
        for k in range(5):
            b = f.read(1)
            if not b:
                raise ValueError()
            n |= (b[0] & 127) << (k*7)
            if b[0] < 128:
                return n
        raise ValueError()

    try:
        with socket.create_connection(('127.0.0.1', 25565), timeout=3) as s:
            body = b'\0\xff\xff\xff\xff\x0f\x09localhost' + struct.pack('>H', 25565) + b'\1'
            s.sendall(bytes([len(body)]) + body + b'\1\0')
            with s.makefile('rb') as f:
                size = read_varint(f)
                if not 0 < size <= 1048576 or read_varint(f) != 0:
                    raise ValueError()
                length = read_varint(f)
                if not 0 < length < size:
                    raise ValueError()
                online = json.loads(f.read(length))['players']['online']
                if type(online) is not int or online < 0:
                    raise ValueError()
    except (OSError, TypeError, KeyError, ValueError) as err:
        raise Refused('unverified') from err
    if online:
        raise Refused('players')


def control(req, policy):
    with open(LOCK, 'a') as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as err:
            raise Refused('busy') from err
        row = next((r for r in inventory() if r['name'] == req['name']), None)
        if not row or row['revision'] != req['revision']:
            raise Refused('changed')
        rule = match(row, policy)
        operation = req['operation']
        if operation not in actions(row, rule):
            raise Refused('denied')
        if rule.get('kind') == 'game' and operation != 'start':
            minecraft_empty()
        # 用完整 ID 固定目标。Docker 采用容器原有的优雅退出时间。
        docker(operation, row['cid'], timeout=145)
        after = next((r for r in inventory() if r['cid'] == row['cid']), None)
        expected = 'exited' if operation == 'stop' else 'running'
        if not after or after['state'] != expected or after['revision'] == row['revision']:
            raise Refused('uncertain')


def hermes(req, policy):
    if not isinstance(req, dict) or not set(req) <= {'operation', 'job', 'revision', 'values'}:
        raise Refused('denied')
    command = req.get('operation')
    if command not in ('summary', 'tasks', 'detail', 'create', 'update', 'delete', 'run', 'resume', 'pause'):
        raise Refused('denied')
    rows = [r for r in inventory() if match(r, policy).get('kind') == 'hermes']
    if len(rows) != 1 or rows[0]['state'] != 'running':
        return {'status': 'offline'} if command == 'summary' else {'error': 'unavailable'}
    target = rows[0]
    # 仅执行随本服务安装的固定代码。请求正文走标准输入，容器用户没有宿主机权限。
    source = Path(__file__).with_name('hermes.py').read_text()
    with open(LOCK, 'a') as lock:
        if command not in ('summary', 'tasks', 'detail'):
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError as err:
                raise Refused('busy') from err
        raw = subprocess.check_output(
            ['/usr/bin/docker', 'exec', '-i', '-u', '10000:10000', target['cid'],
             'python3', '-IB', '-c', source],
            text=True, input=json.dumps(req), timeout=15, stderr=subprocess.DEVNULL)
    result = json.loads(raw)
    if command == 'summary' and 'error' not in result:
        if match(target, policy).get('billing') is True:
            result['billing'] = None
            try:
                data = json.loads(Path('/var/lib/feng-billing/usage.json').read_text())
                if 0 <= time.time() - data['clock'] <= 180:
                    result['billing'] = {'clock': data['clock'], 'amounts': data['amounts']}
            except (ValueError, KeyError, OSError, TypeError):
                pass
        current = sample(target)
        result['memory'] = current[2] if current else None
        result['uptime'] = max(0, int(time.time() - datetime.fromisoformat(target['started']).timestamp()))
    return result


def request(req, policy):
    if req == {'type': 'codex'}:
        # 服务以 -I 启动，固定读取同目录模块，不从请求取路径。
        import runpy
        return runpy.run_path(str(Path(__file__).with_name('codex.py')))['read']()
    if isinstance(req, dict) and set(req) == {'type', 'request'} and req['type'] == 'hermes':
        return hermes(req['request'], policy)
    if req == {'type': 'list'}:
        return {'items': snapshot(inventory(), policy)}
    if (isinstance(req, dict) and set(req) == {'type','name','revision','operation'}
            and req['type'] == 'control' and all(isinstance(v, str) for v in req.values())):
        control(req, policy)
        return {'ok': True}
    raise Refused('denied')


if __name__ == '__main__':
    try:
        reply = request(json.loads(sys.stdin.buffer.readline(65536)), json.loads(POLICY.read_text()))
    except Refused as exc:
        reply = {'error': str(exc)}
    except (ValueError, OSError, subprocess.SubprocessError):
        reply = {'error': 'unavailable'}
    print(json.dumps(reply, ensure_ascii=False))
