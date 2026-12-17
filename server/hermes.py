"""在受管的 Hermes 容器内执行。仅使用本机 API 及只读统计，不向面板返回密钥或会话。"""
from datetime import datetime, timedelta
from hashlib import sha256
from http.client import HTTPConnection
import json
from pathlib import Path
import re
import sqlite3
import sys
import time
from zoneinfo import ZoneInfo

HOME = Path('/opt/data')
FIELDS = ('calls', 'input', 'output', 'read', 'write')
ACTIONS = {'summary', 'tasks', 'detail', 'create', 'update', 'pause', 'resume', 'delete', 'run'}


class Failure(Exception):
    pass


def api(method, path='', body=None):
    key = next((line.partition('=')[2].strip().strip('"\'') for line in
                (HOME / '.env').read_text().splitlines() if line.startswith('API_SERVER_KEY=')), '')
    if not key:
        raise Failure('unavailable')
    conn = HTTPConnection('127.0.0.1', 8642, timeout=5)
    try:
        conn.request(method, '/api/jobs' + path, None if body is None else json.dumps(body),
                     {'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json'})
        response = conn.getresponse()
        if response.status >= 400:
            raise Failure({400: 'invalid', 404: 'changed', 409: 'busy'}.get(response.status, 'unavailable'))
        return json.load(response)
    finally:
        conn.close()


def usage(db, now):
    """按 Hermes 会话开始日期分组，保留辅助调用。推理 token 已包含在输出中。"""
    day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    periods = {'day': day, 'week': day - timedelta(days=day.weekday()),
               'month': day.replace(day=1), 'all': None}
    result = {}
    for period, start in periods.items():
        rows = db.execute("""
            SELECT u.model, sum(u.api_call_count), sum(u.input_tokens), sum(u.output_tokens),
                   sum(u.cache_read_tokens), sum(u.cache_write_tokens)
            FROM session_model_usage u JOIN sessions s ON u.session_id=s.id
            WHERE s.started_at>=? AND s.started_at<=? GROUP BY u.model ORDER BY 2 DESC
        """, (start.timestamp() if start else 0, now.timestamp()))
        total = dict.fromkeys(FIELDS, 0)
        models = []
        for model, *counts in rows:
            values = dict(zip(FIELDS, (int(n or 0) for n in counts)))
            for k in FIELDS:
                total[k] += values[k]
            models.append({'model': (model or '未知')[:96], **values})
        result[period] = {**total, 'models': models[:50]}
    return result


def stamp(value):
    if not value:
        return None
    return int(datetime.fromisoformat(value).timestamp())


def schedule_text(job):
    s = job.get('schedule') or {}
    if s.get('kind') == 'interval':
        return 'every %sm' % s['minutes']
    return s.get('expr') or s.get('run_at') or job.get('schedule_display') or ''


def job_view(job, detail=False):
    # 列表额外携带执行快照，详情只提供定义；两条路径使用相同的版本依据。
    definition = {k: v for k, v in job.items() if k not in ('live_execution', 'latest_execution')}
    digest = sha256(json.dumps(definition, sort_keys=True).encode()).hexdigest()[:24]
    target = job.get('deliver')
    delivery = target if target in ('local', 'weixin') else 'original'
    state = job.get('state')
    paused = state == 'paused'
    active = bool(job.get('enabled')) and not paused
    actions = ['delete']
    basic = not any(job.get(k) for k in ('script', 'no_agent', 'monitor_script', 'monitor_url', 'workdir'))
    if basic and len(job.get('prompt') or '') <= 5000:
        actions.append('update')
    if active and state not in ('running', 'completed'):
        actions.extend(['pause', 'run'])
    elif paused:
        actions.append('resume')
    if state == 'running':
        actions = []
    item = dict(id=job['id'], revision=digest, name=str(job.get('name') or '未命名')[:200],
                schedule=schedule_text(job)[:160], timezone=job.get('timezone') or 'Asia/Singapore',
                state=state, enabled=active, deliver=delivery, actions=actions,
                next=stamp(job.get('next_run_at')), last=stamp(job.get('last_run_at')),
                result='delivery_error' if job.get('last_delivery_error') else job.get('last_status'))
    if detail and basic:
        item['prompt'] = job.get('prompt') or ''
    return item


def summary():
    import hermes_yaml as yaml
    state = json.loads((HOME/'gateway_state.json').read_text())
    cfg = yaml.safe_load((HOME/'config.yaml').read_text())
    now = datetime.now(ZoneInfo('Asia/Singapore'))
    jobs = api('GET', '?include_disabled=true')['jobs']
    active = [j for j in jobs if j.get('enabled') and j.get('state') not in ('paused', 'completed')]
    soon = min((stamp(j['next_run_at']) for j in active if j.get('next_run_at')), default=None)
    try:
        tick = float((HOME/'cron/ticker_heartbeat').read_text().split()[0])
        scheduler = 0 <= time.time() - tick < 180
    except (IndexError, ValueError, OSError):
        scheduler = None
    totals = None
    try:
        db = sqlite3.connect((HOME/'state.db').as_uri()+'?mode=ro', uri=True, timeout=2)
        try:
            db.execute('BEGIN')
            totals = usage(db, now)
        finally:
            db.close()
    except sqlite3.Error:
        pass
    return dict(status=state.get('gateway_state'), weixin=state.get('platforms', {}).get('weixin', {}).get('state'),
                agents=state.get('active_agents'), model=cfg.get('model', {}).get('default'),
                count=len(jobs), enabled=len(active), next=soon, scheduler=scheduler, usage=totals)


def values(data, current=None):
    if not isinstance(data, dict) or set(data) != {'name', 'prompt', 'schedule', 'deliver'}:
        raise Failure('invalid')
    if any(not isinstance(data[k], str) or not 0 < len(data[k].strip()) <= n for k, n in
           [('name', 200), ('prompt', 5000), ('schedule', 160)]):
        raise Failure('invalid')
    body = {k: data[k].strip() for k in ('name', 'prompt', 'schedule')}
    if data['deliver'] in ('local', 'weixin'):
        body['deliver'] = data['deliver']
    elif not current or data['deliver'] != 'original':
        raise Failure('invalid')
    if not current:
        body['timezone'] = 'Asia/Singapore'
    elif body['schedule'] == current['schedule']:
        # 调整名称或内容不重置已有间隔和下一次执行时间。
        del body['schedule']
    return body


def handle(req):
    op = req.get('operation')
    if op not in ACTIONS:
        raise Failure('denied')
    if op == 'summary':
        return summary()
    if op == 'tasks':
        jobs = api('GET', '?include_disabled=true')['jobs']
        return {'items': [job_view(j) for j in jobs]}
    if op == 'create':
        created = api('POST', body=values(req.get('values')))['job']
        return {'ok': True, 'id': created['id']}
    jid = req.get('job')
    if not isinstance(jid, str) or not re.fullmatch('[0-9a-f]{12}', jid):
        raise Failure('denied')
    path = '/' + jid
    item = job_view(api('GET', path)['job'], detail=op == 'detail')
    if req.get('revision') != item['revision']:
        raise Failure('changed')
    if op == 'detail':
        return {'item': item}
    if op not in item['actions']:
        raise Failure('denied')
    if op == 'update':
        api('PATCH', path, values(req.get('values'), item))
    elif op == 'delete':
        if not api('DELETE', path).get('ok'):
            raise Failure('changed')
    else:
        api('POST', path + '/' + op, {})
    return {'ok': True}


if __name__ == '__main__':
    try:
        answer = handle(json.load(sys.stdin))
    except Failure as error:
        answer = {'error': str(error)}
    except Exception:
        answer = {'error': 'unavailable'}
    print(json.dumps(answer, ensure_ascii=False))
