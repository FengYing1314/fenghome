"""使用内存数据库和虚构任务校验用量与定时任务边界。"""
from datetime import datetime
import sqlite3
import unittest
from unittest.mock import patch
from zoneinfo import ZoneInfo

import billing
import bridge
import hermes


class HermesTests(unittest.TestCase):
    def setUp(self):
        self.job = dict(id='0123abcdef12', name='测试', state='scheduled', enabled=True,
                        prompt='查询温度', schedule={'kind': 'cron', 'expr': '0 9 * * *'}, deliver='local')

    def test_usage(self):
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.executescript('''
            create table sessions(id,started_at);
            create table session_model_usage(session_id, model, api_call_count, input_tokens,
                output_tokens, cache_read_tokens, cache_write_tokens);
        ''')
        now = datetime(2030, 4, 1, 8, 0, tzinfo=ZoneInfo('Asia/Singapore'))
        db.executemany('insert into sessions values (?,?)', [(1, now.timestamp()), (2, now.timestamp()-90000)])
        db.executemany('insert into session_model_usage values (?,?,?,?,?,?,?)',
                       [(1,'main',3,45,8,120,6), (1,'aux',1,5,2,4,0), (2,'main',4,12,3,60,0)])
        data = hermes.usage(db, now)
        self.assertEqual(data['all']['calls'], 8)
        for key in ('day','week','month'):
            self.assertEqual(data[key]['calls'], 4)
            self.assertEqual(data[key]['input'], 50)
            self.assertEqual(data[key]['read'], 124)
            self.assertEqual(len(data[key]['models']), 2)

    def test_revisions_and_details(self):
        item = hermes.job_view(dict(self.job, live_execution=None, latest_execution=None))
        self.assertNotIn('prompt',item)
        with patch.object(hermes, 'api', return_value={'job':self.job}) as api:
            req = dict(job=item['id'], revision=item['revision'])
            self.assertEqual(hermes.handle(dict(req,operation='detail'))['item']['prompt'], '查询温度')
            self.assertTrue(hermes.handle(dict(req,operation='run'))['ok'])
            api.assert_called_with('POST','/0123abcdef12/run',{})
            self.job['prompt']='已更新'
            with self.assertRaisesRegex(hermes.Failure,'changed'):
                hermes.handle(dict(req,operation='delete'))
            api.assert_called_with('GET','/0123abcdef12')

    def test_no_injected_options(self):
        values = dict(name='日报',prompt='总结',schedule='0 9 * * *',deliver='local')
        for changes in [dict(script='x'),dict(deliver='external'),dict(prompt='  ')]:
            with self.assertRaises(hermes.Failure):
                hermes.values({**values,**changes})
        for key in ('x/../jobs',None,'000'):
            with self.assertRaises(hermes.Failure):
                hermes.handle(dict(operation='delete', job=key))
        self.assertNotIn('schedule',hermes.values(values,hermes.job_view(self.job)))
        self.assertNotIn('update',hermes.job_view(dict(self.job,script='x'))['actions'])

    def test_billing(self):
        from datetime import timedelta
        now = datetime(2030, 4, 3, 8, tzinfo=ZoneInfo('Asia/Singapore'))
        def row(days, quota):
            return {'type': 2, 'quota': quota, 'created_at': (now - timedelta(days=days)).timestamp()}
        data = billing.snapshot(now, 100, {}, lambda: [row(0, 10), row(1, 25), row(8, 65)])
        self.assertEqual([data[k]['used'] for k in ('day', 'week', 'month', 'all')], [10, 35, 35, 100])
        data = billing.snapshot(now, 111, data, lambda: self.fail('重复回查'))
        self.assertEqual(data['day']['used'], 21)
        data = billing.snapshot(now, 1000, {}, lambda: [row(0, 1)])
        self.assertIsNone(data['day']['used'])
        self.assertEqual(data['all']['used'], 1000)

    def test_container_identity(self):
        row = dict(name='assistant', project='demo', service='other', state='running')
        policy = {'assistant':dict(project='demo',service='gateway',kind='hermes')}
        with patch.object(bridge,'inventory',return_value=[row]), patch.object(bridge.subprocess,'check_output') as run:
            self.assertEqual(bridge.hermes({'operation':'summary'},policy), {'status':'offline'})
            with self.assertRaises(bridge.Refused):
                bridge.hermes({'operation':'exec'},policy)
            run.assert_not_called()


if __name__ == '__main__':
    unittest.main()
