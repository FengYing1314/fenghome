import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import bridge
import codex


class CodexSummaryTests(unittest.TestCase):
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
