import tempfile
import unittest
from unittest.mock import patch
import bridge


class ControlTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.use(patch.object(bridge, 'LOCK', temp.name + '/lock'))
        self.command = self.use(patch.object(bridge, 'docker'))
        self.inventory = self.use(patch.object(bridge, 'inventory'))
        self.probe = self.use(patch.object(bridge, 'minecraft_empty'))
        self.rule = dict(project='demo', service='game', kind='game', manage=True)
        self.policy = {'sample': self.rule}
        self.app = dict(cid='a'*64, name='sample', state='running', project='demo',
                        service='game', revision='first')
        self.msg = dict(type='control', name='sample', revision='first', operation='stop')
        self.inventory.return_value = [self.app]

    def use(self, obj):
        self.addCleanup(obj.stop)
        return obj.start()

    def refused(self, reason, **fields):
        with self.assertRaisesRegex(bridge.Refused, reason):
            bridge.request({**self.msg, **fields}, self.policy)
        self.command.assert_not_called()

    def test_policy_and_revision(self):
        self.refused('changed', revision='old')
        self.refused('changed', name='unlisted')
        self.refused('denied', operation='remove')
        self.refused('denied', operation='start')
        self.refused('denied', extra='anything')
        self.app['project'] = 'different'
        self.refused('denied')
        self.probe.assert_not_called()

    def test_self_protection(self):
        self.app['service'] = self.rule['service'] = 'homeassistant'
        self.refused('denied')

    def test_players_and_unknown_activity(self):
        for why in ('players','unverified'):
            self.probe.side_effect = bridge.Refused(why)
            self.refused(why, operation='stop')
            self.refused(why, operation='restart')

    def test_control_targets_exact_id(self):
        self.inventory.side_effect = [[self.app], [{**self.app, 'revision':'next', 'state':'exited'}]]
        self.assertEqual(bridge.request(self.msg, self.policy), {'ok': True})
        self.probe.assert_called_once()
        self.command.assert_called_once_with('stop', 'a'*64, timeout=145)

    def test_recreated_during_operation(self):
        self.inventory.side_effect = [[self.app], [{**self.app, 'cid':'b'*64, 'state':'exited'}]]
        with self.assertRaisesRegex(bridge.Refused, 'uncertain'):
            bridge.request(self.msg, self.policy)


if __name__ == '__main__':
    unittest.main()
