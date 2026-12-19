/* LocRank central design system runtime v1: theme toggle + AI support everywhere. */
(function(){"use strict";
try{var saved=localStorage.getItem("lr-theme");if(saved)document.documentElement.setAttribute("data-theme",saved);}catch(e){}
function ready(fn){if(document.readyState!=="loading")fn();else document.addEventListener("DOMContentLoaded",fn);}
ready(function(){
  if(!document.querySelector(".lr-theme-toggle")){
    var b=document.createElement("button");b.className="lr-theme-toggle";b.type="button";
    b.setAttribute("aria-label","Toggle dark or light theme");b.textContent="◐";
    b.addEventListener("click",function(){
      var cur=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";
      document.documentElement.setAttribute("data-theme",cur);
      try{localStorage.setItem("lr-theme",cur);}catch(e){}
    });
    document.body.appendChild(b);
  }
  document.querySelectorAll("table").forEach(function(t){
    if(t.parentElement&&!t.parentElement.classList.contains("lr-table-wrap")){
      var w=document.createElement("div");w.className="lr-table-wrap";
      t.parentElement.insertBefore(w,t);w.appendChild(t);
    }
  });
  // AI support on every page: load shared widget unless already present.
  if(!document.querySelector(".hls-root")&&!document.querySelector('script[src*="widget.js"]')){
    var s=document.createElement("script");s.src="/assets/widget.js";s.defer=true;
    document.body.appendChild(s);
  }
});
})();
