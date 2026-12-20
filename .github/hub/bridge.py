"""Normalize trusted connector readbacks. Never execute text or auto-accept results."""
import re
from roles import REPOS, ROLES

def github(issue, repo):
    n = issue.get('issue_number')
    if (repo not in REPOS or type(n) is not int or issue.get('state')!='open'
            or issue.get('url')!=f'https://github.com/{repo}/issues/{n}'
            or issue.get('user',{}).get('login')!='z2idugagr'):
        raise ValueError('Unverified issue')
    match=re.match(r'^\[CODEX\] P([0-3]) .+',issue.get('title',''))
    if not match or not all('## '+h in (issue.get('body') or '') for h in ('Goal','Scope','Acceptance')):
        raise ValueError('Incomplete task')
    return dict(repo=repo,issue=n,priority=int(match[1]),capability='engineering')

def handoff(role,task,ref):
    """Explicit role handoffs must point back to the owner issue."""
    patterns={'DOT':r'W(?:06|07)', 'Muse':r'BIZ-[A-Z0-9-]+', 'ChatGPT':r'PR-[1-9][0-9]*'}
    if role not in patterns or not re.fullmatch(patterns[role],ref):
        raise ValueError('Unexpected channel')
    return dict(task,capability=ROLES[role].capability)

def checkpoint(job):
    if job['state']!='REVIEW':
        raise ValueError('No deliverable')
    return f"[REVIEW] {job['id']} evidence {job['evidence']}. Verify source and PR before acceptance."
