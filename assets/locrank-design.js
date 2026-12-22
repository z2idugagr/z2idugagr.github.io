/* LocRank central design system runtime v3: unified nav/footer, theme persist, single AI support. */
(function(){"use strict";
var KEY="lr-theme";
try{var saved=localStorage.getItem(KEY);if(saved){document.documentElement.setAttribute("data-theme",saved);}}catch(e){}
function ready(fn){if(document.readyState!=="loading")fn();else document.addEventListener("DOMContentLoaded",fn);}
function setTheme(t){document.documentElement.setAttribute("data-theme",t);try{localStorage.setItem(KEY,t);}catch(e){}}
ready(function(){
  document.documentElement.classList.add("lr-on");
  if(!document.documentElement.getAttribute("data-theme")){
    var prefersDark=false;try{prefersDark=window.matchMedia("(prefers-color-scheme: dark)").matches;}catch(e){}
    document.documentElement.setAttribute("data-theme",prefersDark?"dark":"light");
  }
  /* Unified nav (one per page) */
  if(!document.querySelector(".lr-nav")){
    var nav=document.createElement("div");nav.className="lr-nav";nav.setAttribute("role","navigation");nav.setAttribute("aria-label","LocRank");
    nav.innerHTML='<a class="lr-brand" href="/">Loc<b>Rank</b></a>'
      +'<span class="lr-links"><a href="/checker/">Free check</a><a href="/directory/">Tools</a><a href="/quality-score/">Quality Score</a><a href="/pricing/">Pricing</a><a href="/marketplace/">Marketplace</a><a href="/b2b/">Enterprise</a><a href="/api/">API</a><a href="https://hankloc.com/?utm_source=locrank&utm_medium=referral&utm_campaign=nav">HankLoc services</a></span>'
      +'<span class="lr-spacer"></span>'
      +'<button type="button" class="lr-theme-btn" aria-label="Toggle dark or light theme">Theme</button>'
      +'<button type="button" class="lr-support-btn">Project help</button>'
      +'<a class="lr-cta" href="/trial/">Trial US$30</a>';
    if(location.pathname==="/"){
      const trial=nav.querySelector(".lr-cta");
      if(trial){trial.href="/pricing/#packages";trial.textContent="Pricing";}
    }
    var menu=document.createElement("button");
    menu.type="button";
    menu.className="lr-menu";
    menu.setAttribute("aria-label","Menu");
    menu.setAttribute("aria-expanded","false");
    menu.setAttribute("aria-controls","lr-main-links");
    nav.querySelector(".lr-links").id="lr-main-links";
    menu.innerHTML='<svg width="20" height="16" aria-hidden="true" viewBox="0 0 20 16"><path stroke="currentColor" stroke-width="2" d="M0 2h20M0 8h20M0 14h20"/></svg>';
    nav.insertBefore(menu,nav.querySelector(".lr-links"));
    menu.addEventListener("click",function(){menu.setAttribute("aria-expanded",menu.getAttribute("aria-expanded")==="true"?"false":"true");});
    nav.addEventListener("keydown",function(e){if(e.key==="Escape"&&menu.getAttribute("aria-expanded")==="true"){menu.setAttribute("aria-expanded","false");menu.focus();}});
    document.body.insertBefore(nav,document.body.firstChild);
    nav.querySelector(".lr-theme-btn").addEventListener("click",function(){
      setTheme(document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark");
    });
    nav.querySelector(".lr-support-btn").addEventListener("click",openSupport);
  }
  /* Hide legacy top header/nav (unified lr-nav replaces it); keep lang-switcher, breadcrumbs, hero headers with h1 */
  document.querySelectorAll("body > header, body > nav").forEach(function(el){
    if(el.classList.contains("lr-nav")||el.classList.contains("lang-switcher")||el.classList.contains("crumbs"))return;
    if(el.querySelector("h1"))return;
    if(el.tagName==="HEADER"||el.querySelector("a"))el.style.display="none";
  });
  /* Sync page-local theme buttons to persisted setting; remove floating dupes */
  document.querySelectorAll(".lr-theme-toggle").forEach(function(el){el.remove();});
  var localTheme=document.getElementById("theme");
  if(localTheme){localTheme.addEventListener("click",function(){
    setTimeout(function(){try{localStorage.setItem(KEY,document.documentElement.getAttribute("data-theme"));}catch(e){}},0);
  });}
  /* Unified footer (one per page) */
  if(!document.querySelector(".lr-footer")){
    var f=document.createElement("footer");f.className="lr-footer";
    f.innerHTML='<div class="lr-fwrap"><div><strong>LocRank</strong> - Localization QA for brands entering Asia.<br>Fixed prices by PayPal. Enterprise by Wise invoice. Scope confirmed in writing before payment.<br>LocRank.com and HankLoc.com are operated together: LocRank runs free tools, original reviews and quality data; HankLoc sells enterprise services and digital products.</div>'
      +'<nav><a href="/checker/">Free check</a><a href="/trial/">Paid trial</a><a href="/verify-sample/">Verify US$149</a><a href="/pricing/">Pricing</a><a href="/marketplace/">Marketplace</a><a href="/b2b/">Enterprise inquiry</a><a href="/white-label/">White-label</a><a href="/api/">API</a><a href="/share/">Share a score</a><a href="/competitiveness/">Competitiveness</a><a href="/links/">Links</a><a href="/podcast/">Podcast</a><a href="/ai-content-pipeline/">AI content pipeline</a><a href="mailto:hello@hankloc.com">hello@hankloc.com</a></nav></div>';
    document.body.appendChild(f);
  }
  /* Tables scroll on mobile */
  document.querySelectorAll("table").forEach(function(t){
    if(t.parentElement&&!t.parentElement.classList.contains("lr-table-wrap")){
      var w=document.createElement("div");w.className="lr-table-wrap";
      t.parentElement.insertBefore(w,t);w.appendChild(t);
    }
  });
  /* Single AI support: page drawer wins; otherwise load widget once; drop duplicates */
  var hasDrawer=!!document.getElementById("supportDrawer");
  if(hasDrawer){
    document.querySelectorAll(".hls-root").forEach(function(el){el.remove();});
    document.querySelectorAll('script[src*="widget.js"]').forEach(function(el){el.remove();});
  }else if(!document.querySelector('script[src*="widget.js"]')){
    var s=document.createElement("script");s.src="/assets/widget.js?v=5";s.defer=true;document.body.appendChild(s);
  }
  try{new MutationObserver(function(){
    var roots=document.querySelectorAll(".hls-root");
    if(document.getElementById("supportDrawer")){roots.forEach(function(r){r.remove();});}
    else{roots.forEach(function(r,i){if(i>0)r.remove();});}
    var fabs=document.querySelectorAll(".supportFab");
    fabs.forEach(function(r,i){if(i>0)r.remove();});
  }).observe(document.body,{childList:true});}catch(e){}
  function openSupport(){
    var opener=document.querySelector("[data-open-support]");
    if(document.getElementById("supportDrawer")&&opener){opener.click();return;}
    var roots=document.querySelectorAll(".hls-root");
    roots.forEach(function(r,i){if(i>0)r.remove();});
    var btn=document.querySelector(".hls-root button");
    if(btn){btn.click();return;}
    window.location.href="mailto:hello@hankloc.com?subject=LocRank%20support";
  }
});
})();

;(()=>{if(window.top!==window.self||document.querySelector('script[src="/conversion.js"]'))return;
 const s=document.createElement('script');s.src='/conversion.js';document.head.append(s);})();
