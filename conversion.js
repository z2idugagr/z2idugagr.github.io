// Optional checklist. Never forward visitor content, addresses or referral strings to analytics.
(()=>{
'use strict';
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',install,{once:true});return;}
install();
function install(){
if(document.getElementById('qa-kit')||window.top!==window.self)return;
const zh=document.documentElement.lang.toLowerCase().startsWith('zh')||location.pathname.startsWith('/zh-tw/');
const t=(en,tw)=>zh?tw:en;
const log=(name,kind)=>{
 if(typeof window.gtag==='function'&&new URLSearchParams(location.search).get('test')!=='1')
   window.gtag('event',name,{category:kind});
};
const host='https://locrank.com';
const kit=document.createElement('section');
kit.id='qa-kit';
kit.style.cssText='box-sizing:border-box;background:#102639;color:#eef8ff;padding:20px;border-radius:14px;margin:20px auto;max-width:780px;width:94%;text-align:left;font:16px/1.55 system-ui;overflow-wrap:anywhere;clear:both';
const title=t('Get the free QA checklist','免費領取品管清單');
kit.innerHTML='<strong>'+title+'</strong><p>'+t('Taiwan wording and subtitle delivery · optional. Your free results stay available.','台灣用語與字幕交付檢查，免費結果不受影響。')+'</p>'+
 '<form style="display:grid;gap:10px;margin:0"><label>Email<input type="email" autocomplete="email" required maxlength="254" style="box-sizing:border-box;display:block;margin:5px 0;width:100%;min-width:0;background:white;color:#132434;padding:12px;border-radius:8px;font-size:16px"></label>'+
 '<label><input type="checkbox" required style="width:18px;height:18px;vertical-align:middle"> '+t('I agree to email updates from LocRank and HankLoc. Unsubscribe anytime.','我同意接收 LocRank 與 HankLoc 郵件，可隨時取消訂閱。')+'</label>'+
 '<button type="submit" style="cursor:pointer;border:0;border-radius:9px;padding:12px;color:#092435;background:#8eead6;font:bold 16px system-ui;white-space:normal">'+t('Subscribe & download','訂閱並下載')+'</button></form>'+
 '<div role="status" aria-live="polite"></div><a hidden download="QA-checklist.txt" href="/qa-checklist.txt">'+t('Download checklist','下載品管清單')+'</a>'+
 '<div style="margin-top:12px"><a href="'+host+'/pricing/#packages">'+t('Service prices','服務價格')+'</a> · <a href="'+host+'/affiliate/">'+t('Affiliates · 30%','聯盟申請 · 30%')+'</a> · <a href="mailto:hello@hankloc.com">'+t('Contact','聯絡')+'</a> · <a href="/privacy/">'+t('Privacy','隱私')+'</a></div>';
kit.querySelectorAll('a').forEach(a=>a.style.color='#9bf2de');
kit.querySelector('p').style.color='#e0efff';
const footer=document.querySelector('footer');
if(!document.querySelector('#getKit')){
 if(footer)footer.before(kit);else document.body.append(kit);
}
let source=document.querySelector('#srtout')?'subtitle':'site';
const form=kit.querySelector('form'), button=form.querySelector('button'), msg=kit.querySelector('[role=status]');
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(button.disabled||!form.reportValidity())return;
 const email=form.querySelector('input').value.trim();
 button.disabled=true;msg.textContent=t('Saving…','儲存中…');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{
  const response=await fetch('https://locrank-checker-api.z2idugagr.workers.dev/v1/lead',{
   method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
   body:JSON.stringify({email,consent:true,source:location.hostname.endsWith('hankloc.com')?'hankloc-'+source+'-checklist':'locrank-'+source+'-checklist'})
  });
  if(!response.ok)throw Error();
  const data=await response.json();
  const created=response.status===201 && data?.status==="registered" && data.duplicate===false;
  const existing=response.status===200 && data?.status==="already_registered" && data.duplicate===true;
  if((!created && !existing) || data.error || data.stored===false || data.saved===false || data.ok===false || data.success===false)throw Error();
  form.reset();form.hidden=true;form.style.display='none';
  msg.textContent=t('Request accepted. Download below.','已受理，請點下方下載。');
  kit.querySelector('[download]').hidden=false;
  if(created)log('qa_email_accepted',source);
 }catch{
  kit.querySelector('[download]').hidden=false;
  button.disabled=false;msg.textContent=t('Subscription unconfirmed. Download below or retry later.','無法確認訂閱。可直接下載清單，稍後再試。');
 }finally{clearTimeout(timer);}
});
document.addEventListener('qa-complete',e=>{
 const result=document.getElementById(e.detail==='subtitle'?'srtout':'hitList');
 if(!result)return;
 source=e.detail==='subtitle'?'subtitle':'wording';
 const after=source==='subtitle'?document.getElementById('repair')||result:result;
 after.after(kit);
 log('free_qa_complete',source);
});
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href]');if(!a)return;
 const u=new URL(a.href,document.baseURI);
 if(u.hostname.endsWith('.gumroad.com')&&(
   document.querySelector('script[src*="product-intent.js"]')||
   a.closest('.hl-focus')||/lite$|free$/.test(u.pathname)))return;
 if(a.hasAttribute('data-affiliate-apply'))log('affiliate_apply_click','gumroad');
 else if(u.hostname.endsWith('.gumroad.com')&&u.pathname.startsWith('/l/'))log('order_click','gumroad');
 else if(['www.paypal.me','paypal.me'].includes(u.hostname))log('order_click','paypal');
 else if(a.hasAttribute('data-service-order'))log('order_click','service_request');
},true);
}
})();
