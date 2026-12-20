"""Boundary tests only. These assertions never count as platform acceptance."""
import unittest
from platform_queue import BOT, MARK, REPO, action, issue


class QueueTests(unittest.TestCase):
    def test_admission(self):
        raw = dict(user={'login':'z2idugagr'}, number=42, state='open',
                   html_url=f'https://github.com/{REPO}/issues/42',
                   title='[CODEX] P1 [HUB] Check', body='## Goal\n## Scope\n## Acceptance')
        self.assertEqual(issue(raw)['issue'], 42)
        for edit in [dict(state='closed'),dict(user={'login':'guest'}),dict(body=''),
                     dict(title='[CODEX] P1 Other'),dict(pull_request={}),dict(html_url='other')]:
            self.assertIsNone(issue(dict(raw, **edit)))

    def test_backoff(self):
        def comment(stage, who=BOT):
            return dict(user={'login':who},body=MARK+stage+' reference')
        history=[comment('REVIEW','guest')]
        self.assertEqual(action(history), ('run',1))
        history.append(comment('START'))
        self.assertEqual(action(history), ('run',2))
        self.assertEqual(action(history+[comment('REVIEW')])[0], 'done')
        self.assertEqual(action(history*3)[0], 'block')
        self.assertEqual(action(history+[comment('BLOCKED')])[0], 'done')


if __name__ == '__main__':
    unittest.main()
