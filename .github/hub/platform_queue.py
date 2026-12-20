"""GitHub-backed adapter. No model calls and no execution of issue content."""
import argparse
import concurrent.futures
import datetime as dt
import json
import os
import re
import subprocess
import time
import urllib.request

from bridge import github
from roles import REPOS, ROLES

REPO = REPOS[0]
ROOT = 'repos/' + REPO + '/issues'
TITLE = re.compile(r'^\[CODEX\] P[0-3] \[HUB\] .+')
SITES = ('https://locrank.com/', 'https://hankloc.com/')
MARK = '[HUB/1] '
BOT = 'github-actions[bot]'
RESERVE = 50


def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec='milliseconds')


def api(path, body=None):
    args = ['gh', 'api', '--hostname', 'github.com', path]
    if body is not None:
        args += ['--method', 'POST', '--input', '-']
    for attempt in range(3):
        try:
            res = subprocess.run(args, input=json.dumps({'body': body}) if body else None,
                                 capture_output=True, text=True, timeout=18)
            if res.returncode == 0:
                return json.loads(res.stdout)
            if any(code in res.stderr.lower() for code in ('403', '429', 'rate limit')):
                raise RuntimeError('GitHub quota or access denied. Resume on next schedule.')
        except subprocess.TimeoutExpired:
            pass
        if body is not None or attempt == 2:
            raise RuntimeError('GitHub request incomplete. Reconcile before any further writes.')
        time.sleep(2 ** attempt)


def issue(raw):
    if 'pull_request' in raw or not TITLE.match(raw.get('title', '')):
        return None
    try:
        task = github(dict(raw, issue_number=raw['number'], url=raw['html_url']), REPO)
        return dict(task, title=raw['title'], body=raw['body'])
    except (KeyError, ValueError):
        return None


def candidates(number):
    if number:
        items = [api(f'{ROOT}/{number}')]
    else:
        items = []
        for page in range(1, 4):
            batch = api(f'{ROOT}?state=open&creator=z2idugagr&per_page=100&page={page}')
            items.extend(batch)
            if len(batch) < 100:
                break
        else:
            print('::warning::Recovery scan capped at newest 300 owner issues and PRs')
    tasks = [task for raw in items if (task := issue(raw))]
    return sorted(tasks, key=lambda t: (t['priority'], t['issue']))


def action(comments):
    records = [c['body'] for c in comments
               if c['user']['login'] == BOT and c['body'].startswith(MARK)]
    if any(x.startswith((MARK+'REVIEW ', MARK+'BLOCKED ')) for x in records):
        return 'done', 0
    attempts = sum(x.startswith(MARK+'START ') for x in records)
    return ('block' if attempts >= 3 else 'run'), attempts+1


def check(url):
    # Fixed public hosts only. Never send GitHub authorization to a site.
    begin = now()
    try:
        with urllib.request.urlopen(url, timeout=12) as res:
            ok = res.status == 200 and res.geturl() == url and b'<html' in res.read(8192).lower()
            return url, begin, res.status, ok
    except OSError:
        return url, begin, 'unavailable', False


def run(task, write):
    path = f"{ROOT}/{task['issue']}"
    comments = api(path+'/comments?per_page=100')
    if len(comments) >= 100:
        print('::warning::Large timeline needs manual reconciliation')
        return False
    state, attempt = action(comments)
    print(task['issue'], state, attempt)
    if state == 'done' or not write:
        return False
    run_id = int(os.environ['GITHUB_RUN_ID'])
    link = f'https://github.com/{REPO}/actions/runs/{run_id}'

    def post(message):
        if issue(api(path)) != task:
            raise RuntimeError('Task changed or closed')
        result = api(path+'/comments', MARK+message+' '+link)
        if result['user']['login'] != BOT:
            raise RuntimeError('Unexpected sender')

    if state == 'block':
        post('BLOCKED Attempt limit reached. Review service and open a linked recovery issue.')
        return False
    post(f'START attempt={attempt} worker=GitHub-Actions utc={now()}')
    with concurrent.futures.ThreadPoolExecutor(2) as workers:
        results = list(workers.map(check, SITES))
    ok = all(row[-1] for row in results)
    status = 'REVIEW' if ok else ('BLOCKED' if attempt >= 3 else 'RETRY')
    details = '\n'.join(f'- {url} start={stamp} HTTP={code} html={valid}'
                        for url, stamp, code, valid in results)
    routes = ', '.join(f'{role} ({info.capability})' for role, info in ROLES.items())
    post(f'{status} attempt={attempt} finished={now()}\n{details}\n'
         f'Pending independent handoffs: {routes}. No AI start or acceptance inferred.\n')
    return not ok


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--issue', type=int, default=0)
    parser.add_argument('--deliver', action='store_true')
    args = parser.parse_args()
    if args.deliver and (os.getenv('GITHUB_REPOSITORY') != REPO
                         or os.getenv('GITHUB_ACTIONS') != 'true'
                         or os.getenv('GITHUB_EVENT_NAME') not in ('issues', 'schedule', 'workflow_dispatch')
                         or (os.getenv('GITHUB_EVENT_NAME') == 'workflow_dispatch' and
                             (os.getenv('GITHUB_ACTOR') != REPO.split('/')[0]
                              or os.getenv('GITHUB_REF') != 'refs/heads/main'))):
        raise SystemExit('Delivery only from the central workflow')
    quota = api('rate_limit')['resources']['core']
    print('GitHub core', quota['remaining'], '/', quota['limit'], 'reset', quota['reset'])
    # Budget the largest batch before any delivery. Leave the reserve untouched.
    budget = 12 if args.issue else 100
    if quota['remaining'] < RESERVE + budget:
        raise SystemExit('API reserve reached. Issues stay durable for recovery.')
    failed = False
    tasks = candidates(args.issue)
    # Rotate through a backlog so completed open issues cannot starve later pages.
    start = (int(time.time() // 7200) % max(1, (len(tasks) + 11) // 12)) * 12
    batch = tasks[start:start+12]
    print('Trigger', os.getenv('GITHUB_EVENT_NAME', 'diagnostic'), 'candidates', len(tasks),
          'batch', len(batch), 'utc', now())
    for task in batch:
        failed |= run(task, args.deliver)
    if failed:
        raise SystemExit('Site check failed. See issue timeline.')


if __name__ == '__main__':
    main()
