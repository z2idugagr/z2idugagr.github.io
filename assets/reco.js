/* LocRank related tools block. Rule based, category matched.
   Honest labels only: Free tool, Paid option, Digital product.
   No popularity claims. Clicks fire gtag reco_click {from, to}.
   Basic results stay free with no login and no forced email.
   Paid options are listed separately and never gate a free result. */
(function () {
  "use strict";
  var CATALOG = {
    checker: { href: "/checker/", label: "Free tool", en: "Taiwan wording checker", zh: "台灣用詞檢查工具", enNote: "Paste copy and see mainland wording flagged with Taiwan fixes.", zhNote: "貼上文案，標出大陸用詞並給台灣修正。" },
    srt: { href: "/srt-checker/", label: "Free tool", en: "SRT subtitle checker", zh: "SRT 字幕檢查工具", enNote: "Check subtitle wording and simplified residue line by line.", zhNote: "逐行檢查字幕用詞與簡體殘留。" },
    gameui: { href: "/game-ui-checker/", label: "Free tool", en: "Game UI string table checker", zh: "遊戲 UI 字串表檢查工具", enNote: "CSV, JSON, and key=value tables checked for Taiwan wording.", zhNote: "檢查 CSV、JSON 與 key=value 字串表的台灣用詞。" },
    quiz: { href: "/taiwan-wording-challenge/", label: "Free tool", en: "Taiwan Wording Challenge", zh: "台灣用詞挑戰", enNote: "Ten questions, a score out of 100, and a challenge link for a friend.", zhNote: "10 題測驗、100 分評分，還可產生挑戰連結給朋友。" },
    gamescore: { href: "/game-loc-score/", label: "Free tool", en: "Game localization score", zh: "遊戲在地化評分挑戰", enNote: "Paste store copy or UI strings and get an A to F Taiwan grade.", zhNote: "貼上商店文案或 UI 字串，取得 A 到 F 級台灣在地化評分。" },
    subscore: { href: "/subtitle-score/", label: "Free tool", en: "Subtitle quality score", zh: "字幕品質挑戰", enNote: "Reading speed, line length, and Taiwan wording in one grade.", zhNote: "閱讀速度、行長與台灣用詞，一次評分。" },
    cheat: { href: "/free/", label: "Free tool", en: "Taiwan wording cheat sheet", zh: "台灣用詞對照精華表", enNote: "The word pairs that most often go wrong, on one page.", zhNote: "最常翻錯的用詞對照，整理在一頁。" },
    embed: { href: "/partners/embed/", label: "Free tool", en: "Embed the checker on your site", zh: "把檢查工具嵌入你的網站", enNote: "A free widget for your readers. No sign-up, no API key.", zhNote: "免費小工具給你的讀者使用，不用註冊、不用 API 金鑰。" },
    verify: { href: "https://www.paypal.me/a2idugagr/149USD", label: "Paid option", en: "Verify report, US$149", zh: "Verify 驗證報告，US$149", enNote: "A human verification report with a risk level and a Pass or Fail call.", zhNote: "人工驗證報告，含風險等級與 Pass 或 Fail 判定。" },
    trial: { href: "/trial/", label: "Paid option", en: "Paid pilot trial", zh: "付費試點", enNote: "A small paid pilot before any larger commitment.", zhNote: "先以小規模付費試點確認，再談更大合作。" },
    airbnb: { href: "/airbnb-welcome-book/", label: "Digital product", en: "Airbnb welcome book template, US$9.99", zh: "Airbnb 迎賓手冊模板，US$9.99", enNote: "A 12 page printable guest guidebook with fill in blanks.", zhNote: "12 頁可列印迎賓手冊，空白欄位自行填寫。" }
  };
  var RULES = {
    checker: ["quiz", "srt", "gameui", "cheat", "verify"],
    srt: ["subscore", "checker", "quiz", "cheat", "verify"],
    gameui: ["gamescore", "checker", "quiz", "trial"],
    quiz: ["checker", "cheat", "gamescore", "subscore", "verify"],
    gamescore: ["gameui", "subscore", "checker", "trial"],
    subscore: ["srt", "checker", "quiz", "verify"],
    airbnb: ["checker", "cheat", "quiz", "verify"],
    embed: ["checker", "quiz", "cheat"]
  };
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function withUtm(href, from, to) {
    var sep = href.indexOf("?") >= 0 ? "&" : "?";
    if (href.indexOf("http") === 0 && href.indexOf("locrank.com") < 0) return href;
    return href + sep + "utm_source=reco&utm_medium=related&utm_campaign=ecosystem&utm_content=" + encodeURIComponent(from + "-to-" + to);
  }
  function render(slot) {
    var from = slot.getAttribute("data-locrank-reco") || "checker";
    var lang = slot.getAttribute("data-lang") || ((document.documentElement.lang || "").indexOf("zh") === 0 ? "zh" : "en");
    var items = (RULES[from] || RULES.checker).filter(function (k) { return k !== from && CATALOG[k]; });
    var heading = lang === "zh" ? "相關免費工具與下一步" : "Related free tools and next steps";
    var sub = lang === "zh"
      ? "免費工具不用登入、不用留 email。付費選項分開列出，不會擋住免費結果。"
      : "Free tools need no login and no email. Paid options are listed separately and never block a free result.";
    var labelZh = { "Free tool": "免費工具", "Paid option": "付費選項", "Digital product": "數位產品" };
    var cards = items.map(function (key) {
      var c = CATALOG[key];
      var title = lang === "zh" ? c.zh : c.en;
      var note = lang === "zh" ? c.zhNote : c.enNote;
      var label = lang === "zh" ? (labelZh[c.label] || c.label) : c.label;
      var external = c.href.indexOf("http") === 0 ? ' target="_blank" rel="noopener"' : "";
      return '<a data-reco-to="' + esc(key) + '" href="' + esc(withUtm(c.href, from, key)) + '"' + external +
        ' style="display:block;background:#10201E;border:1px solid #1F403A;border-radius:12px;padding:14px 16px;text-decoration:none;color:#E7EEF5;">' +
        '<span style="display:inline-block;font-size:12px;font-weight:900;letter-spacing:.04em;color:#2DD4BF;border:1px solid #1F403A;border-radius:999px;padding:2px 8px;">' + esc(label) + '</span>' +
        '<span style="display:block;font-weight:900;margin-top:8px;line-height:1.5;">' + esc(title) + '</span>' +
        '<span style="display:block;color:#B9CADA;font-size:14px;line-height:1.7;margin-top:4px;">' + esc(note) + '</span></a>';
    }).join("");
    slot.innerHTML =
      '<section aria-label="' + esc(heading) + '" style="margin-top:22px;background:#132E2A;border:1px solid #1F403A;border-radius:16px;padding:20px;">' +
      '<h2 style="font-size:20px;margin:0 0 6px;">' + esc(heading) + '</h2>' +
      '<p style="color:#B9CADA;line-height:1.8;margin:0 0 14px;">' + esc(sub) + '</p>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;">' + cards + '</div></section>';
    slot.querySelectorAll("[data-reco-to]").forEach(function (a) {
      a.addEventListener("click", function () {
        if (typeof window.gtag === "function") {
          window.gtag("event", "reco_click", { from: from, to: a.getAttribute("data-reco-to") });
        }
      });
    });
  }
  function init() {
    document.querySelectorAll("[data-locrank-reco]").forEach(render);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
