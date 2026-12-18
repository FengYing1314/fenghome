import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import bridge
import codex


class CodexSummaryTests(unittest.TestCase):
    def test_only_actionable_alerts_have_ids(self):
        ident = '0123456789abcdef' + '0'*8
        raw = dict(clock=99, received=100, alerts=[
            dict(id=ident, managed=True), dict(id=ident, managed=False),
            dict(id='invalid', managed=True), dict(id=ident, managed='yes')])
        valid, *invalid = codex.summary(raw, 101)['alerts']
        self.assertEqual(valid['id'], ident)
        self.assertTrue(all('id' not in a and not a['managed'] for a in invalid))
        self.assertNotIn('alerts', codex.summary(raw, 200))

    def test_auto_ready_and_subagent(self):
        raw = dict(clock=99, received=100, auto_ready=True,auto_workers=False,
                   alerts=[dict(id='a'*24,managed=True,worker=True)])
        data = codex.summary(raw,101)
        self.assertTrue(data['auto_ready'])
        self.assertFalse(data['auto_workers'])
        self.assertTrue(data['alerts'][0]['worker'])
        self.assertFalse(data['alerts'][0]['managed'])
        self.assertNotIn('id',data['alerts'][0])

    def test_only_allowed_fields(self):
        raw = {'clock': 199, 'received': 200, 'other': 'private',
               'activity': {'asof': 196, 'rows': [{'label':'工程', 'title':'private', 'last':199}]},
               'spend': {'asof':170, 'amounts': {'day': None, 'all': 0, 'private': 2}},
               'usage': {'days': [{'total':0, 'private':1}], 'periods': {
                   'day': {'models':[{'model':'demo','private':1}], 'output':True, 'cached':42}}}}
        data = codex.summary(raw, 202)
        self.assertNotIn('private',json.dumps(data))
        self.assertEqual(data['activity']['rows'][0]['label'],'工程')
        self.assertEqual(data['spend']['amounts']['all'],0)
        self.assertIsNone(data['usage']['periods']['day']['output'])
        self.assertIsNone(data['spend']['amounts']['day'])
        self.assertIsNone(data['activity']['rows'][0]['sample_at'])
        day = data['usage']['periods']['day']
        self.assertEqual(day['cached'], 42)
        self.assertIsNone(day['timed_ms'])
        self.assertIsNone(day['models'][0]['input'])

    def test_numeric_samples(self):
        sample = {'last_output': 12, 'last_ms': 230, 'last_input': 24, 'last_cached': 0, 'sample_at': 199}
        timing = {'timed_output': 45, 'timed_ms': 670, 'timed_calls': 2}
        model = {'model': 'demo', 'input': 24, 'cached': 0,
                 'timed_output': 12, 'timed_ms': 230, 'timed_calls': 1}
        raw = {'clock': 200, 'received': 200, 'activity': {'asof': 200, 'rows': [sample]},
               'usage': {'periods': {'week': {**timing, 'models': [model]}}}}
        data = codex.summary(raw, 202)
        week = data['usage']['periods']['week']
        for actual, expected in ((data['activity']['rows'][0], sample), (week, timing), (week['models'][0], model)):
            self.assertEqual({k: actual[k] for k in expected}, expected)

    def test_invalid_samples_are_redacted(self):
        sample = {'last_output': False, 'last_ms': -1, 'last_input': 'private',
                  'last_cached': {'private': 1}, 'sample_at': float('nan')}
        timing = {'timed_output': ['private'], 'timed_ms': float('inf'), 'timed_calls': True}
        model = {**timing, 'input': 10**18 + 1, 'cached': '123'}
        raw = {'clock': 200, 'received': 200, 'activity': {'asof': 200, 'rows': [sample]},
               'usage': {'periods': {'day': {**timing, 'models': [model]}}}}
        data = codex.summary(raw, 202)
        day = data['usage']['periods']['day']
        for actual, invalid in ((data['activity']['rows'][0], sample), (day, timing), (day['models'][0], model)):
            for key in invalid:
                self.assertIsNone(actual[key], key)
        self.assertNotIn('private', json.dumps(data, allow_nan=False))

    def test_stale(self):
        self.assertEqual(codex.summary({'clock': 1,'received':99}, 100)['status'],'offline')
        self.assertNotIn('activity',codex.summary({'clock':99,'received':98,'activity':{'asof':2}},100))
        with tempfile.TemporaryDirectory() as d:
            file=Path(d)/'r'
            with patch.object(codex,'FILE',file):
                self.assertEqual(codex.read()['status'],'offline')
                file.write_text('[]')
                self.assertEqual(codex.read()['status'],'offline')

    def test_readonly(self):
        with self.assertRaises(bridge.Refused):
            bridge.request({'type':'codex','operation':'retry'}, {})
        with patch('runpy.run_path',return_value={'read':lambda: {'status':'online'}}):
            self.assertEqual(bridge.request({'type':'codex'}, {}),{'status':'online'})
