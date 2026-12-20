"""Run offline checks and a loopback exercise. No upstream agents or accounts."""
import asyncio
import csv
import math
import os
import secrets
import sys
import tempfile
import time
from pathlib import Path
from aiohttp.test_utils import TestClient, TestServer
from aiohttp import web
from hub import Bus, application, ROLES, REPOS

def recovery(path):
    b=Bus(path)
    for n,p in [('low',3),('urgent',0)]:
        assert b.put(n,'DOT',p)
        assert not b.put(n,'DOT',p)
    first=b.take('DOT')
    assert first['id']=='urgent'
    for stage in ['RECEIVED','AWAKE','STARTED','CHECKPOINT']:
        b.report('DOT',dict(first,stage=stage,checkpoint='page-3'))
    b.db.close()
    b=Bus(path)
    for i in range(3):
        b.db.execute("UPDATE jobs SET expires=1 WHERE id='urgent'")
        b.expire()
        b.db.execute("UPDATE jobs SET ready=0 WHERE id='urgent'")
        if i<2:
            new=b.take('DOT')
            assert new['checkpoint']=='page-3' and new['attempt']==i+2
            try:
                b.report('DOT',dict(first,stage='FAILED'))
            except web.HTTPConflict:
                pass
            else:
                raise AssertionError('stale worker')
    assert b.db.execute("SELECT state FROM jobs WHERE id='urgent'").fetchone()[0]=='BLOCKED'
    assert b.take('DOT')['id']=='low'
    b.db.close()
    print('PASS priority, replay, restart, timeout, stale token, retries, blocked')

async def main(output):
    with tempfile.TemporaryDirectory() as tmp:
        recovery(Path(tmp)/'test.db')
    disk=tempfile.TemporaryDirectory()
    b=Bus(Path(disk.name)/'queue.db')
    keys={r:secrets.token_urlsafe() for r in [*ROLES,'viewer','intake','reviewer']}
    def auth(r):
        return {'Authorization':'Bearer '+keys[r]}
    async with TestClient(TestServer(application(b,keys))) as c:
        async def post(r,path,data,expected):
            async with c.post(path,json=data,headers=auth(r)) as res:
                assert res.status==expected,(path,res.status)
                if expected!=204 and expected<400:
                    return await res.json()
        assert (await c.get('/dashboard')).status==401
        assert (await c.get('/dashboard',headers=auth('viewer'))).status==200
        assert (await c.get('/status',headers=auth('DOT'))).status==403
        await post('viewer','/webhook',{},403)
        await post('intake','/webhook',{},400)
        await post('DOT','/next',dict(capability='content'),400)
        print('PASS authentication, role isolation and validation')
        count=100
        slots=int(os.environ.get("HUB_TEST_SLOTS","4"))
        assert slots>0 and count%slots==0
        marks={}
        clock=time.perf_counter_ns
        original=b.record
        def log(key,stage):
            original(key,stage)
            if stage=='DISPATCH':
                marks[key]['dispatch']=clock()
        b.record=log
        original_put=b.put
        def put(key,*args):
            ok=original_put(key,*args)
            if ok:
                marks[key]['write']=clock()
            return ok
        b.put=put
        async def worker(role,cap):
            for i in range(count//slots):
                job=await post(role,'/next',dict(capability=cap),200)
                key=job['id']
                assert key.endswith(':'+cap)
                row=marks[key]
                row['receive']=clock()
                async def simulated_handler():
                    row['wake']=clock()
                    await post(role,'/report',dict(job,stage='RECEIVED'),204)
                    await post(role,'/report',dict(job,stage='AWAKE'),204)
                    row['start']=clock()
                    assert job['attempt']==1
                    await post(role,'/report',dict(job,stage='STARTED'),204)
                    await post(role,'/report',dict(job,stage='REVIEW',evidence='test-pass'),204)
                    await post('reviewer','/report',dict(id=key,stage='ACCEPTED'),204)
                await asyncio.create_task(simulated_handler())
        async def producer(i,cap):
            args=dict(repo=REPOS[i%2],issue=i+1,capability=cap,priority=i%4)
            key=f"{args['repo']}#{i+1}:{cap}"
            marks[key]={'submit':clock()}
            assert (await post('intake','/webhook',args,201))['new']
            if i==0:
                assert not (await post('intake','/webhook',args,200))['new']
        workers=[asyncio.create_task(worker(r,a.capability)) for r,a in ROLES.items() for _ in range(slots)]
        for i in range(count):
            await asyncio.gather(*(producer(i,a.capability) for a in ROLES.values()))
        await asyncio.gather(*workers)
        assert b.db.execute("SELECT count(*) FROM jobs WHERE state='ACCEPTED'").fetchone()[0]==count*4
        data=await (await c.get('/status',headers=auth('viewer'))).text()
        assert 'fence' not in data and all(k not in data for k in keys.values())
        cols=['write','dispatch','receive','wake','start']
        with open(output,'w',newline='') as f:
            writer=csv.writer(f)
            writer.writerow(['simulated_id','submit_ns']+[s+'_ns' for s in cols])
            for k,m in marks.items():
                writer.writerow([k,m['submit']]+[m[s] for s in cols])
        for s in cols:
            vals=sorted((m[s]-m['submit'])/1e6 for m in marks.values())
            print(s,'n',len(vals),'p50/p95/p99 ms',*[round(vals[math.ceil(q*len(vals))-1],3) for q in (.5,.95,.99)])
        print('PASS four simulated roles, loopback HTTP, temporary disk SQLite WAL')

if __name__=='__main__':
    asyncio.run(asyncio.wait_for(main(sys.argv[1]),90))
