/* LocRank shareable result card (2026-12-16).
   Canvas-generated score card, two variants:
     card-a: score as the main visual
     card-b: grade plus challenge copy ("Can you beat my score?")
   Sizes: 1080x1080 and 1200x630. The card only carries the score,
   grade, findings count and top fix categories. User text is never
   read, drawn or shared. Free, no login, no email.
   Events: share_card_generate, share_card_share and share_click,
   each with product / variant (share events also carry channel).
   Share URLs carry utm_content=card-a or card-b. */
(function () {
  "use strict";

  var SIZES = {
    square: { w: 1080, h: 1080, label: "1080 x 1080" },
    wide: { w: 1200, h: 630, label: "1200 x 630" }
  };
  var COLORS = {
    bg: "#10201E", panel: "#132E2A", line: "#1F403A",
    accent: "#2DD4BF", accentDark: "#132E2A",
    text: "#E7EEF5", muted: "#B9CADA", faint: "#A9BAC9"
  };

  function gradeOf(score) {
    var s = Number(score) || 0;
    if (s >= 90) return "A";
    if (s >= 80) return "B";
    if (s >= 70) return "C";
    if (s >= 60) return "D";
    return "F";
  }

  function track(name, params) {
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("event", name, params || {});
    }
  }

  /* Top fix categories: server category counts when present, otherwise
     the severity split. Labels are capped and stripped of markup so a
     stray value can never turn into card copy. */
  function topCategories(data, lang) {
    var out = [];
    var cats = data.categoryCounts;
    if (cats && typeof cats === "object") {
      Object.keys(cats).forEach(function (k) {
        var n = Number(cats[k]) || 0;
        if (n > 0) out.push({ label: String(k).replace(/[<>"']/g, "").slice(0, 24), count: n });
      });
      out.sort(function (a, b) { return b.count - a.count; });
      out = out.slice(0, 3);
    }
    if (!out.length && data.severityCounts) {
      var names = lang === "en"
        ? { S1: "S1 critical", S2: "S2 major", S3: "S3 minor" }
        : { S1: "S1 嚴重", S2: "S2 主要", S3: "S3 次要" };
      ["S1", "S2", "S3"].forEach(function (k) {
        var n = Number(data.severityCounts[k]) || 0;
        if (n > 0) out.push({ label: names[k], count: n });
      });
    }
    return out;
  }

  function copyFor(lang) {
    if (lang === "en") {
      return {
        scoreLabel: "Health score", gradeLabel: "Grade",
        findings: function (n) { return n + (n === 1 ? " finding" : " findings") + " to fix"; },
        clean: "No known issues found",
        topFixes: "Top fix categories",
        challenge: "Can you beat my score?",
        challengeSub: "Free Taiwan wording check. No login, no email.",
        freeLine: "Free check. No login, no email.",
        heading: "Share your score card",
        note: "The image only shows your score, grade, findings count and top fix categories. Your text is never included.",
        variantA: "Score card", variantB: "Challenge card",
        shareBtn: "Share image", downloadBtn: "Download PNG", copyBtn: "Copy share link",
        copied: "Share link copied.", downloaded: "Image downloaded.",
        shareFallback: "Sharing is not available here, so the image was downloaded instead."
      };
    }
    return {
      scoreLabel: "健康分數", gradeLabel: "等級",
      findings: function (n) { return "發現 " + n + " 項問題"; },
      clean: "未檢出已知問題",
      topFixes: "問題最集中的類別",
      challenge: "你能贏我嗎？",
      challengeSub: "免費台灣用詞檢查，不用登入、不用留 email。",
      freeLine: "免費檢查，不用登入、不用留 email。",
      heading: "分享你的分數卡",
      note: "圖片只顯示分數、等級、問題總數與問題類別，絕不包含你貼上的文字。",
      variantA: "分數卡", variantB: "挑戰卡",
      shareBtn: "分享圖片", downloadBtn: "下載 PNG", copyBtn: "複製分享連結",
      copied: "分享連結已複製。", downloaded: "圖片已下載。",
      shareFallback: "這個瀏覽器不支援直接分享，已改為下載圖片。"
    };
  }

  function shareUrl(data, variant) {
    var base = data.url || "https://locrank.com/checker/";
    var sep = base.indexOf("?") > -1 ? "&" : "?";
    return base + sep + "utm_source=share-card&utm_medium=social&utm_campaign=share-card&utm_content=" + variant;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Pure drawing step: takes a 2d context so it can be exercised with
     a mock context in local tests. */
  function draw(ctx, w, h, data, variant) {
    var lang = data.lang === "en" ? "en" : "zh";
    var t = copyFor(lang);
    var score = Math.max(0, Math.min(100, Math.round(Number(data.score) || 0)));
    var grade = data.grade || gradeOf(score);
    var total = Math.max(0, Math.round(Number(data.total) || 0));
    var cats = topCategories(data, lang);
    var wide = w > h;
    var pad = wide ? 36 : 72;
    var font = function (weight, size) {
      return weight + " " + size + "px Inter, 'Noto Sans TC', sans-serif";
    };

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = COLORS.accent;
    ctx.fillRect(0, 0, w, 14);
    roundRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 28);
    ctx.fillStyle = COLORS.panel;
    ctx.fill();
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 2;
    ctx.stroke();

    var x = pad + 56;
    var maxW = w - pad * 2 - 112;
    var y = pad + (wide ? 58 : 96);

    /* Brand row */
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = COLORS.accent;
    roundRect(ctx, x, y - 44, 56, 56, 12);
    ctx.fill();
    ctx.fillStyle = COLORS.accentDark;
    ctx.font = font(900, 38);
    ctx.fillText("L", x + 16, y);
    ctx.fillStyle = COLORS.text;
    ctx.font = font(900, 40);
    ctx.fillText("LocRank", x + 76, y);
    ctx.fillStyle = COLORS.muted;
    ctx.font = font(600, wide ? 30 : 34);
    ctx.fillText(String(data.productName || "LocRank Checker").slice(0, 42), x, y + (wide ? 42 : 64));
    y += wide ? 84 : 128;

    if (variant === "card-b") {
      /* Challenge variant: grade badge plus challenge copy lead. */
      ctx.fillStyle = COLORS.accent;
      ctx.font = font(900, wide ? 64 : 92);
      ctx.fillText(t.challenge, x, y + (wide ? 56 : 84));
      y += wide ? 80 : 138;
      var badgeR = wide ? 54 : 96;
      ctx.beginPath();
      ctx.arc(x + badgeR, y + badgeR, badgeR, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.accent;
      ctx.fill();
      ctx.fillStyle = COLORS.accentDark;
      ctx.textAlign = "center";
      ctx.font = font(900, wide ? 62 : 108);
      ctx.fillText(grade, x + badgeR, y + badgeR + (wide ? 22 : 38));
      ctx.textAlign = "left";
      ctx.fillStyle = COLORS.text;
      ctx.font = font(900, wide ? 72 : 118);
      ctx.fillText(score + " / 100", x + badgeR * 2 + 44, y + badgeR + (wide ? 8 : 10));
      ctx.fillStyle = COLORS.muted;
      ctx.font = font(600, wide ? 26 : 36);
      ctx.fillText(t.gradeLabel + " " + grade + " · " + (total > 0 ? t.findings(total) : t.clean),
        x + badgeR * 2 + 48, y + badgeR + (wide ? 44 : 68));
      y += badgeR * 2 + (wide ? 28 : 56);
      ctx.fillStyle = COLORS.muted;
      ctx.font = font(600, wide ? 25 : 36);
      ctx.fillText(t.challengeSub, x, y);
      y += wide ? 6 : 30;
    } else {
      /* Score variant: the number is the main visual. */
      ctx.fillStyle = COLORS.muted;
      ctx.font = font(700, wide ? 32 : 38);
      ctx.fillText(t.scoreLabel, x, y);
      ctx.fillStyle = COLORS.accent;
      ctx.font = font(900, wide ? 170 : 300);
      var scoreText = String(score);
      ctx.fillText(scoreText, x, y + (wide ? 156 : 272));
      var scoreW = ctx.measureText ? ctx.measureText(scoreText).width : scoreText.length * 120;
      ctx.fillStyle = COLORS.muted;
      ctx.font = font(700, wide ? 44 : 56);
      ctx.fillText("/ 100", x + scoreW + 24, y + (wide ? 156 : 272));
      var badgeX = Math.min(x + scoreW + (wide ? 210 : 250), x + maxW - 120);
      roundRect(ctx, badgeX, y + (wide ? 52 : 150), wide ? 104 : 118, wide ? 104 : 118, 24);
      ctx.fillStyle = COLORS.accent;
      ctx.fill();
      ctx.fillStyle = COLORS.accentDark;
      ctx.textAlign = "center";
      ctx.font = font(900, 72);
      ctx.fillText(grade, badgeX + (wide ? 52 : 59), y + (wide ? 124 : 232));
      ctx.textAlign = "left";
      y += wide ? 196 : 356;
      ctx.fillStyle = COLORS.text;
      ctx.font = font(700, wide ? 32 : 44);
      ctx.fillText((total > 0 ? t.findings(total) : t.clean) + " · " + t.gradeLabel + " " + grade, x, y);
      y += wide ? 10 : 44;
    }

    /* Top fix categories (counts only, never user text). */
    if (cats.length) {
      y += wide ? 24 : 44;
      ctx.fillStyle = COLORS.faint;
      ctx.font = font(700, wide ? 23 : 30);
      ctx.fillText(t.topFixes, x, y);
      y += wide ? 12 : 22;
      var chipX = x;
      cats.forEach(function (c) {
        var label = c.label + " x " + c.count;
        ctx.font = font(700, wide ? 25 : 32);
        var chipW = (ctx.measureText ? ctx.measureText(label).width : label.length * 18) + 44;
        if (chipX + chipW > x + maxW && chipX > x) { chipX = x; y += wide ? 62 : 74; }
        roundRect(ctx, chipX, y, chipW, wide ? 42 : 58, 21);
        ctx.strokeStyle = COLORS.accent;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = COLORS.text;
        ctx.fillText(label, chipX + 22, y + (wide ? 29 : 40));
        chipX += chipW + 16;
      });
      y += wide ? 42 : 58;
    }

    /* Footer: product URL plus the free line. */
    var footY = h - pad - (wide ? 46 : 52);
    ctx.fillStyle = COLORS.accent;
    ctx.font = font(900, wide ? 30 : 40);
    var displayUrl = String(data.displayUrl || "locrank.com/checker").slice(0, 48);
    ctx.fillText(displayUrl, x, footY);
    ctx.fillStyle = COLORS.muted;
    ctx.font = font(600, wide ? 23 : 30);
    ctx.fillText(t.freeLine, x, footY + (wide ? 32 : 44));
    return { score: score, grade: grade, total: total, categories: cats, variant: variant, width: w, height: h };
  }

  function makeCanvas(data, variant, sizeKey) {
    var size = SIZES[sizeKey] || SIZES.square;
    var canvas = document.createElement("canvas");
    canvas.width = size.w;
    canvas.height = size.h;
    draw(canvas.getContext("2d"), size.w, size.h, data, variant);
    return canvas;
  }

  function fileName(data, variant, sizeKey) {
    var size = SIZES[sizeKey] || SIZES.square;
    return "locrank-" + (data.product || "checker") + "-" + variant + "-" + size.w + "x" + size.h + ".png";
  }

  function canvasBlob(canvas) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) canvas.toBlob(resolve, "image/png");
      else resolve(null);
    });
  }

  function download(canvas, data, variant, sizeKey) {
    return canvasBlob(canvas).then(function (blob) {
      var a = document.createElement("a");
      a.download = fileName(data, variant, sizeKey);
      if (blob && window.URL && URL.createObjectURL) {
        a.href = URL.createObjectURL(blob);
      } else {
        a.href = canvas.toDataURL("image/png");
      }
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (a.href.indexOf("blob:") === 0) setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    });
  }

  /* Attach the card UI into a slot element inside a result view.
     data: { product, productName, score, total, categoryCounts,
             severityCounts, url, displayUrl, lang } */
  function attach(slot, data) {
    if (!slot || !data) return;
    var lang = data.lang === "en" ? "en" : "zh";
    var t = copyFor(lang);
    var variant = "card-a";
    var sizeKey = "square";
    var canvas = null;

    slot.innerHTML =
      '<p style="margin-top:16px;"><strong>' + t.heading + '</strong></p>' +
      '<p class="fine" style="margin-top:4px;">' + t.note + '</p>' +
      '<div class="share-row" role="group" aria-label="card variant">' +
      '<button type="button" data-card-variant="card-a" aria-pressed="true">' + t.variantA + '</button>' +
      '<button type="button" data-card-variant="card-b" aria-pressed="false">' + t.variantB + '</button>' +
      '<button type="button" data-card-size="square" aria-pressed="true">' + SIZES.square.label + '</button>' +
      '<button type="button" data-card-size="wide" aria-pressed="false">' + SIZES.wide.label + '</button>' +
      '</div>' +
      '<div data-card-preview style="margin-top:12px;"></div>' +
      '<div class="share-row">' +
      '<button type="button" data-card-action="share">' + t.shareBtn + '</button>' +
      '<button type="button" data-card-action="download">' + t.downloadBtn + '</button>' +
      '<button type="button" data-card-action="copy">' + t.copyBtn + '</button>' +
      '</div>' +
      '<p class="fine" data-card-msg aria-live="polite"></p>';

    var preview = slot.querySelector("[data-card-preview]");
    var msg = slot.querySelector("[data-card-msg]");

    function paintButtons() {
      slot.querySelectorAll("[data-card-variant]").forEach(function (b) {
        var on = b.getAttribute("data-card-variant") === variant;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.borderColor = on ? "#2DD4BF" : "";
        b.style.color = on ? "#2DD4BF" : "";
      });
      slot.querySelectorAll("[data-card-size]").forEach(function (b) {
        var on = b.getAttribute("data-card-size") === sizeKey;
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.style.borderColor = on ? "#2DD4BF" : "";
        b.style.color = on ? "#2DD4BF" : "";
      });
    }

    function render() {
      canvas = makeCanvas(data, variant, sizeKey);
      canvas.style.maxWidth = sizeKey === "wide" ? "100%" : "420px";
      canvas.style.width = "100%";
      canvas.style.height = "auto";
      canvas.style.borderRadius = "12px";
      canvas.style.border = "1px solid #1F403A";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", t.heading + " " + (Number(data.score) || 0) + "/100");
      preview.innerHTML = "";
      preview.appendChild(canvas);
      paintButtons();
      track("share_card_generate", { product: data.product || "checker", variant: variant, size: SIZES[sizeKey].w + "x" + SIZES[sizeKey].h });
    }

    function reportShare(channel) {
      var params = { product: data.product || "checker", variant: variant, channel: channel };
      track("share_card_share", params);
      track("share_click", params);
    }

    slot.querySelectorAll("[data-card-variant]").forEach(function (b) {
      b.addEventListener("click", function () { variant = b.getAttribute("data-card-variant"); render(); });
    });
    slot.querySelectorAll("[data-card-size]").forEach(function (b) {
      b.addEventListener("click", function () { sizeKey = b.getAttribute("data-card-size"); render(); });
    });
    slot.querySelectorAll("[data-card-action]").forEach(function (b) {
      b.addEventListener("click", function () {
        var action = b.getAttribute("data-card-action");
        if (!canvas) render();
        if (action === "copy") {
          var url = shareUrl(data, variant);
          var done = function () { msg.textContent = t.copied; };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).then(done, function () { msg.textContent = url; });
          } else { msg.textContent = url; }
          reportShare("copy-link");
          return;
        }
        if (action === "download") {
          download(canvas, data, variant, sizeKey).then(function () { msg.textContent = t.downloaded; });
          reportShare("download");
          return;
        }
        /* Web Share API with the image file where available. */
        canvasBlob(canvas).then(function (blob) {
          var url = shareUrl(data, variant);
          var text = (lang === "en"
            ? "My Taiwan wording health score is " + (Number(data.score) || 0) + "/100. " + t.challenge + " "
            : "我的台灣用詞健康分數是 " + (Number(data.score) || 0) + "/100。" + t.challenge + " ") + url;
          if (blob && navigator.share && typeof File !== "undefined") {
            var file = new File([blob], fileName(data, variant, sizeKey), { type: "image/png" });
            if (!navigator.canShare || navigator.canShare({ files: [file] })) {
              return navigator.share({ files: [file], title: "LocRank", text: text, url: url }).then(function () {
                reportShare("web-share");
              }, function (err) {
                if (err && err.name === "AbortError") return;
                return download(canvas, data, variant, sizeKey).then(function () {
                  msg.textContent = t.shareFallback;
                  reportShare("download");
                });
              });
            }
          }
          return download(canvas, data, variant, sizeKey).then(function () {
            msg.textContent = t.shareFallback;
            reportShare("download");
          });
        });
      });
    });

    render();
  }

  var api = {
    attach: attach,
    gradeOf: gradeOf,
    shareUrl: shareUrl,
    _draw: draw,
    _topCategories: topCategories,
    _sizes: SIZES
  };
  if (typeof window !== "undefined") window.LocRankShareCard = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
