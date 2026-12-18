"""读取桌面监控的内存盘快照。只允许面板契约中的标量和列表。"""
import json
import math
import re
import time
from pathlib import Path

FILE = Path('/run/feng-codex/summary.json')
PERIODS = ('day', 'week', 'month', 'all')
TIMING = 'timed_output timed_ms timed_calls'


def number(v):
    if type(v) in (int, float) and 0 <= v <= 10**18 and math.isfinite(v):
        return v
    return None


def text(v):
    if not isinstance(v, str) or len(v) > 100 or any(s in v for s in ('://', '\\', 'sk-', '/home/')):
        return ''
    return v.strip()[:64]


def flag(v):
    return v if type(v) is bool else None


def fields(row, nums='', labels='', flags=''):
    return {**{k: number(row.get(k)) for k in nums.split()},
            **{k: text(row.get(k)) for k in labels.split()},
            **{k: flag(row.get(k)) for k in flags.split()}}


def rows(data, key, limit, *args):
    return [fields(v, *args) for v in data.get(key, [])[:limit] if isinstance(v, dict)]


def summary(raw, now):
    result = fields(raw, 'clock received proxy recovering', 'route', 'auto_ready auto_workers')
    if any(not v or not -30 <= now - v <= 60 for v in (result['received'],result['clock'])):
        return {'status':'offline', 'clock': result['clock']}
    result['status'] = 'online'
    result['alerts'] = rows(raw, 'alerts', 16, 'last', 'label stage id', 'managed worker')
    for alert in result['alerts']:
        if alert['worker'] or alert['managed'] is not True or not re.fullmatch(r'[a-f0-9]{24}', alert['id']):
            alert.pop('id')
            alert['managed'] = False
    a = raw.get('activity')
    if isinstance(a,dict) and -30 <= now - (number(a.get('asof')) or 0) <= 60:
        result['activity'] = fields(a, 'asof running workers waiting', '', 'desktop')
        result['activity']['rows'] = rows(
            a, 'rows', 12, 'started last context window last_output last_ms last_input last_cached sample_at',
            'key label stage provider model effort', 'worker')
    q = raw.get('quota')
    if isinstance(q,dict):
        result['quota'] = fields(q, 'asof')
        result['quota']['windows'] = rows(q, 'windows', 3, 'seconds used reset')
    b = raw.get('spend')
    if isinstance(b,dict):
        result['spend'] = fields(b, 'asof balance', '', 'limited')
        result['spend']['amounts'] = fields(b.get('amounts') or {}, ' '.join(PERIODS))
    u = raw.get('usage')
    if isinstance(u,dict):
        info = result['usage'] = fields(u, 'asof', 'since')
        info['days'] = rows(u, 'days', 14, 'total calls', 'date')
        info['periods'] = {}
        for name in PERIODS:
            item = u.get('periods',{}).get(name)
            if isinstance(item,dict):
                row = fields(item, f'total input cached output reasoning calls threads {TIMING}')
                row['models'] = rows(item, 'models', 64, f'total calls input cached {TIMING}', 'model provider')
                info['periods'][name] = row
    return result


def read():
    try:
        with FILE.open('rb') as fp:
            return summary(json.loads(fp.read(98304)), time.time())
    except (OSError, ValueError, TypeError, AttributeError, RecursionError):
        return {'status':'offline'}
