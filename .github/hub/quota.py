"""Read only the official Codex app-server rate windows. Never print raw messages."""
import asyncio
import json
import time


async def request(proc, ident, method, params):
    message = dict(method=method, params=params)
    if ident is not None:
        message['id'] = ident
    proc.stdin.write((json.dumps(message) + '\n').encode())
    await proc.stdin.drain()
    if ident is None:
        return
    while line := await proc.stdout.readline():
        response = json.loads(line)
        if response.get('id') == ident:
            if 'error' in response:
                raise ValueError('unavailable')
            return response['result']
    raise EOFError()


async def read_windows():
    proc = await asyncio.create_subprocess_exec(
        'codex', 'app-server', '--listen', 'stdio://', stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.DEVNULL)
    try:
        await request(proc, 1, 'initialize', {
            'clientInfo': {'name': 'operations_quota', 'version': '1.0'}})
        await request(proc, None, 'initialized', {})
        data = await request(proc, 2, 'account/rateLimits/read',
                             {'excludeResetCreditDetails': True})
        windows = {}
        for name in ('primary', 'secondary'):
            window = data['rateLimits'].get(name) or {}
            usage, reset = window.get('usedPercent'), window.get('resetsAt')
            if type(usage) is int and 0 <= usage <= 100:
                windows[name] = dict(usedPercent=usage,
                                     resetsAt=reset if type(reset) is int else None)
        return windows
    finally:
        proc.stdin.close()
        if proc.returncode is None:
            try:
                proc.terminate()
            except ProcessLookupError:
                pass
        await proc.wait()


async def probe():
    try:
        return await asyncio.wait_for(read_windows(), 12)
    except (OSError, EOFError, ValueError, KeyError, TypeError, AttributeError, asyncio.TimeoutError):
        return {}


def pause_until(windows, now):
    deadlines = []
    for window in windows.values():
        if window['usedPercent'] >= 95:
            reset = window.get('resetsAt') or 0
            deadlines.append(reset if reset > now else now + 900)
    return max(deadlines, default=0)


if __name__ == '__main__':
    windows = asyncio.run(probe())
    print(json.dumps(dict(source='account/rateLimits/read', windows=windows or None,
                          state=('unknown' if not windows else
                                 'pause' if pause_until(windows, time.time()) else 'available'))))


def cooldown(data, now, strikes):
    """Use server wait as a floor. Billing or unbounded quota requires confirmation."""
    reason = data.get('code')
    status = data.get('http_status')
    if reason not in ('insufficient_quota', 'rate_limit_exceeded', 'usage_limit_reached') and status != 429:
        return None
    retry = data.get('retry_after', 0)
    reset = data.get('resets_at', 0)
    if not all(type(v) is int and 0 <= v < 10**11 for v in (retry, reset)):
        raise ValueError('invalid time')
    if reason == 'insufficient_quota' or (reason == 'usage_limit_reached' and reset <= now and not retry):
        return -1
    return max(now + max(retry, 60 * 2 ** min(strikes, 6)), reset)
