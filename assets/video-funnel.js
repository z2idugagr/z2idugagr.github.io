/* Fixed event labels only. No form values, URLs, customer IDs or payment data. */
(function () {
  "use strict";
  const actions = new Set(["video_portfolio_click","video_sample_play","video_sample_open","video_whatsapp_click","video_trial_click","video_inquiry_draft_prepared","video_inquiry_copy_click","video_email_open"]);
  const samples = new Set(["beauty-reel","technology-product","wedding-editing","real-estate","demo-reel"]);
  const sources = new Set(["home","hero","esg","inquiry","brief","email-brief","whatsapp-brief",...samples]);
  const played = new Set();
  function record(action, source) {
    if (!actions.has(action) || !sources.has(source) || new URLSearchParams(location.search).get("test")==="1") return;
    if (typeof window.gtag !== "function") return;
    window.gtag("event",action,{video_source:source});
  }
  window.LRVideoFunnel=Object.freeze({record});
  document.addEventListener("click",function (event) {
    const element=event.target.closest && event.target.closest("[data-lr-video-action]");
    if (element) record(element.dataset.lrVideoAction,element.dataset.lrVideoSource);
  });
  document.addEventListener("playing",function (event) {
    const video=event.target;
    if (!video || video.tagName !== "VIDEO") return;
    const card=video.closest(".video-card"),source=card && card.id;
    if (!samples.has(source) || played.has(source)) return;
    played.add(source);
    record("video_sample_play",source);
  },true);
})();
