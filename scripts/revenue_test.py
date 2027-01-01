from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
routes={'portfolio/short-video':'trial','portfolio/translation':'translate','portfolio/localization':'localize','portfolio/subtitles':'subtitle','white-label':'white','verify-sample':'verify'}
with sync_playwright() as w:
 for eng,width,exe in [(w.webkit,390,os.getenv('WK')), (w.chromium,1440,os.getenv('CHROME_PATH'))]:
  b=eng.launch(executable_path=exe)
  p=b.new_page(viewport={'width':width,'height':844},is_mobile=width==390,reduced_motion='reduce')
  p.set_default_timeout(6500)
  def local(r):
   u=urlsplit(r.request.url)
   f=root/u.path.lstrip('/')
   if f.is_dir():f=f/'index.html'
   if u.hostname=='locrank.com' and f.is_file() and r.request.method=='GET':return r.fulfill(path=f)
   return r.abort()
  p.route('**/*',local)
  for path,key in routes.items():
   p.goto('https://locrank.com/'+path+'/')
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),path
   p.locator('a[href="/quote/?service='+key+'#brief"]').first.click()
   p.wait_for_selector('#qty')
   assert p.input_value('#service')==key
   print('PASS',width,path)
  for key,n,value in [('translate',1000,'80.00'),('localize',1,'40.00'),('toen',1,'30.00'),('subtitle',6,'36.00'),('review',1,'20.00'),('trial',1,'30.00'),('white',12,'1320.00'),('white',13,'Manual'),('verify',2,'Manual'),('verify',0,'positive'),('verify',1,'149.00')]:
   p.select_option('#service',key);p.fill('#qty',str(n));assert value in p.inner_text('#usd'),(key,p.inner_text('#usd'))
  p.check('#rush');assert 'Manual' in p.inner_text('#usd');p.uncheck('#rush')
  p.evaluate('window.ev=[];window.gtag=(...a)=>ev.push(a)')
  for field in ['scope','budget','due','asset']:p.fill('#'+field,'https://example.invalid/private-test')
  p.click('#prepare button');assert '149.00' in p.input_value('#draft')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  if os.getenv('SHOTS'):p.screenshot(path=os.environ['SHOTS']+'/brief'+str(width)+'.png')
  p.evaluate("document.addEventListener('click',e=>e.preventDefault(),true)")
  p.click('#inquiry');assert p.evaluate("ev.some(a=>a[1]==='quote_form_click')&&ev.some(a=>a[1]==='quote_draft_ready')&&!JSON.stringify(ev).includes('private-test')")
  assert 'private-test' not in p.get_attribute('#inquiry','href')
  p.fill('#budget','USD 400');assert p.is_hidden('#draft')
  print('PASS',width,'price rules, draft, reset, privacy and form click')
  b.close()
