"""定时读取 New API 的单密钥消费。只保留统计基线，不保存明细、提示词或凭据。"""
from datetime import datetime, timedelta
from decimal import Decimal
import hashlib
from http.client import HTTPSConnection
import json
import os
from pathlib import Path
import sys
import time
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

DEST = Path('/var/lib/feng-billing/usage.json')


def get(host, path, key=None):
    conn = HTTPSConnection(host, timeout=6)
    try:
        conn.request('GET', path, headers={'Authorization': 'Bearer ' + key} if key else {})
        response = conn.getresponse()
        if response.status != 200:
            raise ValueError()
        return json.load(response)['data']
    finally:
        conn.close()


def snapshot(now, total, previous, read_logs):
    """仅在周期切换时回查明细。回查被截断且无法确定起点时留空。"""
    day = now.replace(hour=0, minute=0, second=0, microsecond=0)
    out = {'all': {'used': total}}
    logs = None
    for name, boundary in [('day', day), ('week', day-timedelta(days=day.weekday())),
                           ('month', day.replace(day=1))]:
        start = int(boundary.timestamp())
        old = previous.get(name, {})
        if old.get('start') == start and old.get('base') is not None and total >= old['base']:
            base = old['base']
        else:
            if logs is None:
                logs = read_logs()
            spent = sum(int(row['quota']) for row in logs if row['type'] == 2 and row['created_at'] >= start)
            covered = spent == total or any(row['created_at'] < start for row in logs)
            base = total - spent if covered and 0 <= spent <= total else None
        out[name] = {'start': start, 'base': base, 'used': total - base if base is not None else None}
    return out


def collect():
    cfg = dict(line.split('=', 1) for line in Path('/opt/hermes/data/.env').read_text().splitlines()
               if line.startswith(('OPENAI_API_KEY=', 'OPENAI_BASE_URL=')))
    host = os.environ['NEW_API_HOST']
    url = urlsplit(cfg['OPENAI_BASE_URL'].strip().strip('"\''))
    if url.scheme != 'https' or url.netloc != host:
        raise ValueError()
    key = cfg['OPENAI_API_KEY'].strip().strip('"\'')
    tag = hashlib.sha256((host + key).encode()).hexdigest()
    cached = json.loads(DEST.read_text()) if DEST.exists() else {}
    now = datetime.now(ZoneInfo('Asia/Singapore'))
    if cached.get('tag') != tag:
        cached = {}
    if cached.get('date') == now.date().isoformat():
        unit = cached['unit']
    else:
        meta = get(host, '/api/status')
        unit = int(meta['quota_per_unit'])
        if unit <= 0 or meta['quota_display_type'] != 'USD':
            raise ValueError()
    total = int(get(host, '/api/usage/token/', key)['total_used'])
    if total < 0:
        raise ValueError()
    def logs():
        history = get(host, '/api/log/token', key)
        # 防止在两次读取之间恰好出现新扣费，污染周期起点。
        if int(get(host, '/api/usage/token/', key)['total_used']) != total:
            raise ValueError()
        return history
    stats = snapshot(now, total, cached.get('stats', {}), logs)
    amounts = {k: str(Decimal(v['used']) / unit) if v['used'] is not None else None for k,v in stats.items()}
    tmp = DEST.with_suffix('.tmp')
    tmp.write_text(json.dumps(dict(tag=tag, clock=int(time.time()), date=now.date().isoformat(),
                                   stats=stats, amounts=amounts, unit=unit)))
    tmp.replace(DEST)


if __name__ == '__main__':
    try:
        collect()
    except Exception:
        sys.exit('New API billing data unavailable')
