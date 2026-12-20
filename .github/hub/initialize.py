"""Create private role keys once, without emitting them."""
import json
import os
import secrets
from pathlib import Path
from roles import ROLES

if __name__ == '__main__':
    os.umask(0o077)
    root=Path(os.environ['HUB_PRIVATE_DIR'])
    root.mkdir(mode=0o700,exist_ok=True)
    if root.stat().st_uid!=os.getuid() or root.stat().st_mode & 0o077:
        raise PermissionError('Use a private directory')
    with (root/'keys.json').open('x') as f:
        json.dump({k:secrets.token_urlsafe() for k in [*ROLES,'viewer','intake','reviewer']},f)
