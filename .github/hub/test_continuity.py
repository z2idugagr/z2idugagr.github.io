"""Fault-injection tests, not provider telemetry."""
import tempfile
import time
import unittest
from pathlib import Path
from unittest.mock import patch
from aiohttp import web
from hub import Bus
from quota import cooldown, pause_until


class Continuity(unittest.TestCase):
    def test_pause(self):
        with tempfile.TemporaryDirectory() as root:
            path = Path(root)/'journal.sqlite'
            bus = Bus(path)
            bus.put('work', 'Codex', 0)
            bus.put('independent', 'DOT', 1)
            old = bus.take('Codex')
            for stage in ('RECEIVED','AWAKE','STARTED','CHECKPOINT'):
                bus.report('Codex',dict(old,stage=stage,checkpoint='sha-1'))
            bus.report('Codex', dict(old,stage='FAILED',http_status=429,retry_after=600,checkpoint='sha-2'))
            bus.db.close()
            bus = Bus(path)
            self.assertIsNone(bus.take('Codex'))
            self.assertEqual(bus.take('DOT')['id'],'independent')
            with self.assertRaises(web.HTTPConflict):
                bus.report('Codex',dict(old,stage='REVIEW',evidence='late'))
            with patch('hub.time.time',return_value=time.time()+601):
                resumed=bus.take('Codex')
                self.assertEqual((resumed['attempt'],resumed['checkpoint']),(1,'sha-2'))
                self.assertNotEqual(resumed['fence'],old['fence'])
                bus.report('Codex',dict(resumed,stage='QUOTA',code='insufficient_quota'))
            self.assertIsNone(bus.take('Codex'))
            bus.db.close()

    def test_quota(self):
        self.assertEqual(pause_until({},100),0)
        self.assertEqual(pause_until({'primary':dict(usedPercent=96,resetsAt=300)},100),300)
        self.assertEqual(cooldown({'http_status':429,'retry_after':1200},100,0),1300)
        self.assertEqual(cooldown({'code':'usage_limit_reached'},100,0),-1)
        self.assertIsNone(cooldown({'http_status':500},100,0))
        with self.assertRaises(ValueError):
            cooldown({'http_status':429,'retry_after':-1},100,0)


if __name__=='__main__':
    unittest.main()
