"""Single process, loopback only. The journal and the queue commit together."""
import asyncio
import base64
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from pathlib import Path
from aiohttp import web
from quota import cooldown, pause_until, probe
from roles import ROLES, ROUTE, REPOS

def require(condition):
    if not condition:
        raise web.HTTPBadRequest()

class Bus:
    def __init__(self, path, lease=60):
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.executescript("""
        PRAGMA journal_mode=WAL;
        PRAGMA synchronous=FULL;
        CREATE TABLE IF NOT EXISTS jobs(
          id TEXT PRIMARY KEY, role TEXT, priority INTEGER, state TEXT,
          attempt INTEGER DEFAULT 0, fence TEXT, expires REAL, checkpoint TEXT DEFAULT '',
          evidence TEXT DEFAULT '', ready REAL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS limits(
          role TEXT PRIMARY KEY, until REAL NOT NULL, strikes INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS events(
          seq INTEGER PRIMARY KEY, id TEXT, stage TEXT, at REAL, attempt INTEGER);
        """)
        self.lease = lease
        self.online = {}
        self.signal = asyncio.Event()

    def record(self, key, state):
        self.db.execute('UPDATE jobs SET state=? WHERE id=?', (state,key))
        self.db.execute('INSERT INTO events(id,stage,at,attempt) SELECT id,?,?,attempt FROM jobs WHERE id=?',
                        (state,time.time(),key))
        self.signal.set()
        self.signal = asyncio.Event()

    def put(self, key, role, priority):
        with self.db:
            inserted = self.db.execute('INSERT OR IGNORE INTO jobs(id,role,priority) VALUES(?,?,?)',
                                       (key,role,priority)).rowcount
            if inserted:
                self.record(key,'QUEUED')
            return bool(inserted)

    def retry(self, job):
        self.db.execute('UPDATE jobs SET ready=?, fence=NULL, expires=NULL WHERE id=?',
                        (time.time()+2**(job['attempt']-1),job['id']))
        self.record(job['id'], 'BLOCKED' if job['attempt'] >= 3 else 'RETRY')

    def expire(self):
        with self.db:
            for job in self.db.execute("SELECT * FROM jobs WHERE expires<=?", (time.time(),)).fetchall():
                self.retry(job)

    def pause(self, role, until):
        self.db.execute("""INSERT INTO limits VALUES(?,?,1)
            ON CONFLICT(role) DO UPDATE SET strikes=strikes+1,
            until=CASE WHEN until=-1 OR excluded.until=-1 THEN -1
                       ELSE MAX(until,excluded.until) END""", (role,until))

    def take(self, role):
        with self.db:
            limit = self.db.execute('SELECT until FROM limits WHERE role=?',(role,)).fetchone()
            if limit and (limit[0] == -1 or limit[0] > time.time()):
                return
            job = self.db.execute("""SELECT * FROM jobs WHERE role=? AND state IN ('QUEUED','RETRY','PAUSED')
                AND ready<=? ORDER BY priority,rowid LIMIT 1""",(role,time.time())).fetchone()
            if not job:
                return
            key, token = job['id'], secrets.token_urlsafe()
            self.db.execute('UPDATE jobs SET fence=?,attempt=attempt+1,expires=? WHERE id=?',
                            (token,time.time()+self.lease,key))
            self.record(key,'DISPATCH')
            return dict(id=key,fence=token,checkpoint=job['checkpoint'],attempt=job['attempt']+1)

    def report(self, role, data):
        key, stage = data.get('id'), data.get('stage')
        require(isinstance(key,str) and isinstance(stage,str))
        with self.db:
            job = self.db.execute('SELECT * FROM jobs WHERE id=?',(key,)).fetchone()
            if not job:
                raise web.HTTPNotFound()
            if role == 'reviewer' and job['state']=='REVIEW' and stage in ('ACCEPTED','CHANGES'):
                self.record(key,stage)
                return
            if (job['role']!=role or not job['fence'] or job['fence']!=data.get('fence')
                    or job['expires']<=time.time()):
                raise web.HTTPConflict()
            if stage in ('FAILED', 'QUOTA'):
                strikes = self.db.execute('SELECT strikes FROM limits WHERE role=?', (role,)).fetchone()
                try:
                    until = cooldown(data, time.time(), strikes[0] if strikes else 0)
                except ValueError:
                    raise web.HTTPBadRequest()
                if until is not None:
                    point = data.get('checkpoint', job['checkpoint'])
                    require(isinstance(point,str) and re.fullmatch(r'[a-zA-Z0-9._:-]{0,96}',point))
                    self.pause(role, until)
                    self.db.execute("""UPDATE jobs SET checkpoint=?,fence=NULL,expires=NULL,
                        attempt=attempt-1 WHERE id=?""", (point or job['checkpoint'],key))
                    self.record(key,'PAUSED')
                    return
                require(stage=='FAILED')
                self.retry(job)
                return
            allowed = {'DISPATCH':('RECEIVED',),'RECEIVED':('AWAKE',),
                       'AWAKE':('STARTED',),'STARTED':('CHECKPOINT','REVIEW'),
                       'CHECKPOINT':('CHECKPOINT','REVIEW')}
            require(stage in allowed.get(job['state'],()))
            if stage=='CHECKPOINT':
                point = data.get('checkpoint')
                require(isinstance(point,str) and re.fullmatch(r'[a-zA-Z0-9._:-]{1,96}',point))
                self.db.execute('UPDATE jobs SET checkpoint=? WHERE id=?',(point,key))
            if stage=='REVIEW':
                self.db.execute('DELETE FROM limits WHERE role=? AND until>0 AND until<=?',(role,time.time()))
                proof = data.get('evidence')
                require(isinstance(proof,str) and re.fullmatch(r'[a-zA-Z0-9._:#/-]{1,160}',proof))
                self.db.execute('UPDATE jobs SET evidence=?,expires=NULL,fence=NULL WHERE id=?',(proof,key))
            else:
                self.db.execute('UPDATE jobs SET expires=? WHERE id=?',(time.time()+self.lease,key))
            self.record(key,stage)

def application(bus, keys):
    if set(keys)!=set(ROLES)|{'intake','viewer','reviewer'} or len(set(keys.values()))!=len(keys) or any(
            not isinstance(k,str) or len(k)<32 or not k.isascii() for k in keys.values()):
        raise ValueError('Configure distinct private keys')
    @web.middleware
    async def auth(request,handler):
        token = request.headers.get('Authorization','').encode()
        if request.path=='/dashboard' and hmac.compare_digest(token, b'Basic '+base64.b64encode(('viewer:'+keys['viewer']).encode())):
            token=('Bearer '+keys['viewer']).encode()
        for role,key in keys.items():
            if hmac.compare_digest(token,('Bearer '+key).encode()):
                request['role']=role
                break
        else:
            raise web.HTTPUnauthorized(headers={'WWW-Authenticate':'Basic realm="Operations"'} if request.path=='/dashboard' else {})
        res = await handler(request)
        res.headers['Cache-Control']='no-store'
        return res

    app=web.Application(middlewares=[auth],client_max_size=8192)
    routes=web.RouteTableDef()

    async def body(req):
        require(req.content_type=='application/json')
        try:
            data=await req.json()
        except ValueError:
            raise web.HTTPBadRequest()
        require(isinstance(data,dict))
        return data

    @routes.post('/webhook')
    async def submit(req):
        if req['role']!='intake':
            raise web.HTTPForbidden()
        data=await body(req)
        repo,n,cap,p=(data.get(k) for k in ('repo','issue','capability','priority'))
        require(repo in REPOS and type(n)==int and 0<n<10**10 and isinstance(cap,str)
                and cap in ROUTE and type(p)==int and 0<=p<=3)
        key=f'{repo}#{n}:{cap}'
        new=bus.put(key,ROUTE[cap],p)
        return web.json_response(dict(id=key,new=new),status=201 if new else 200)

    @routes.post('/next')
    async def next_job(req):
        role=req['role']
        if role not in ROLES:
            raise web.HTTPForbidden()
        require((await body(req)).get('capability')==ROLES[role].capability)
        bus.online[role]=time.time()
        deadline=time.monotonic()+15
        while time.monotonic()<deadline:
            event=bus.signal
            task=bus.take(role)
            if task:
                return web.json_response(task)
            try:
                await asyncio.wait_for(event.wait(),0.25)
            except asyncio.TimeoutError:
                pass
        return web.Response(status=204)

    @routes.post('/resume')
    async def resume(req):
        if req['role'] != 'reviewer':
            raise web.HTTPForbidden()
        data=await body(req)
        role=data.get('role')
        require(isinstance(role,str) and role in ROLES and data.get('confirmed_available') is True)
        with bus.db:
            changed=bus.db.execute('DELETE FROM limits WHERE role=? AND until=-1',(role,)).rowcount
            if not changed:
                raise web.HTTPConflict()
        return web.Response(status=204)

    @routes.post('/report')
    async def report(req):
        role=req['role']
        bus.report(role,await body(req))
        if role in ROLES:
            bus.online[role]=time.time()
        return web.Response(status=204)

    @routes.get('/status')
    async def status(req):
        if req['role'] not in ('viewer','reviewer','intake'):
            raise web.HTTPForbidden()
        def rows(sql):
            return [dict(r) for r in bus.db.execute(sql)]
        return web.json_response(dict(agents={r:dict(capability=a.capability,channel=a.channel,
            online=time.time()-bus.online.get(r,0)<35) for r,a in ROLES.items()},
            limits=rows('SELECT role,until,strikes FROM limits'),
            jobs=rows('SELECT id,role,priority,state,attempt,checkpoint,evidence FROM jobs ORDER BY rowid DESC LIMIT 100'),
            events=rows('SELECT * FROM events ORDER BY seq DESC LIMIT 100')))

    @routes.get('/dashboard')
    async def dashboard(req):
        if req['role']!='viewer':
            raise web.HTTPForbidden()
        result=await status(req)
        import html
        data=json.loads(result.text)
        page='<meta charset=utf-8><meta http-equiv=refresh content=2><title>Operations</title><style>body{font:16px system-ui;margin:3%;color:#153653}table{width:100%;text-align:left}td,th{padding:8px;border-bottom:1px solid #ccd}th{background:#def}</style><h1>LocRank × HankLoc</h1>'
        for name,items in [('Agents',[dict(role=k,**v) for k,v in data['agents'].items()]),
                           ('Quota holds',data['limits']),('Tasks',data['jobs']),('Events · Unix seconds',data['events'])]:
            page+='<h2>'+name+'</h2><table>'
            if items:
                page+='<tr>'+''.join('<th>'+html.escape(k)+'</th>' for k in items[0])+'</tr>'
            for item in items:
                page+='<tr>'+''.join('<td>'+html.escape(str(v))+'</td>' for v in item.values())+'</tr>'
            page+='</table>'
        return web.Response(text=page,content_type='text/html',headers={'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"})

    async def sweep(app):
        async def loop():
            while True:
                bus.expire()
                await asyncio.sleep(.25)
        async def guard():
            while True:
                windows=await probe()
                until=pause_until(windows,time.time())
                if until:
                    with bus.db:
                        bus.pause('Codex',until)
                await asyncio.sleep(900)
        guard_task=None
        if os.getenv('HUB_CODEX_LIMITS')=='1':
            guard_task=asyncio.create_task(guard())
        task=asyncio.create_task(loop())
        yield
        if guard_task:
            guard_task.cancel()
            await asyncio.gather(guard_task,return_exceptions=True)
        task.cancel()
        await asyncio.gather(task,return_exceptions=True)
        bus.db.close()
    app.cleanup_ctx.append(sweep)
    app.add_routes(routes)
    return app

if __name__=='__main__':
    os.umask(0o077)
    home=Path(os.environ['HUB_PRIVATE_DIR'])
    if home.stat().st_mode & 0o077 or home.stat().st_uid!=os.getuid():
        raise PermissionError('Use a private directory')
    keys=json.loads((home/'keys.json').read_text())
    web.run_app(application(Bus(home/'queue.sqlite'),keys),host='127.0.0.1',port=8765,access_log=None)
