/* Add audio from the existing shared manifest without changing report originals. */
(function () {
  "use strict";
  const siteBase = new URL("../", document.currentScript.src);
  const file = new URLSearchParams(location.search).get("file") || "";
  const rules = [
    ["india", /^(?:印度医药日报|India_Pharma_Daily)_/],
    ["russia", /^(?:俄罗斯医药日报|Russia_Pharma_Daily)_/],
    ["brazil", /^(?:巴西医药日报|Brazil_Pharma_Daily)_/],
    ["uscn", /^美国对华合规与医药监管日报_/]
  ];
  const country = rules.find(function (rule) { return rule[1].test(file); });
  if (country) {
    const home = new URL(country[0] + "/", siteBase);
    if (/^(India|Russia|Brazil)_Pharma_Daily_/.test(file)) home.searchParams.set("lang", "en");
    document.querySelector(".topbar a").href = home.href;
  }

  window.prepareDailyAudio = async function () {
    const content = document.getElementById("content");
    const status = document.createElement("p");
    status.id = "audioStatus";
    status.setAttribute("role", "status");
    status.style.cssText = "color:#57606a;font-size:14px;margin:0 0 16px";
    content.prepend(status);
    const audio = document.getElementById("aAudio");
    audio.addEventListener("error", function () {
      status.textContent = "音频暂不可用，请稍后重试。Audio unavailable.";
    });
    // Original embedded links remain authoritative for old reports.
    const embedded = content.querySelector('a[href*=".mp3"], audio[src], audio source[src]');
    if (embedded) {
      if (embedded.tagName === "A" && new URLSearchParams(location.search).get("play") === "1") embedded.click();
      return;
    }
    const controller = new AbortController();
    const timeout = setTimeout(function () { controller.abort(); }, 5000);
    try {
      const response = await fetch(new URL("daily-manifest.json", siteBase), { signal: controller.signal });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const manifest = await response.json();
      const entry = manifest.reports.find(function (report) {
        return Object.values(report.documents || {}).some(function (doc) { return doc.path === "reports/" + file; });
      });
      if (entry && entry.audio && entry.audio.path && entry.audio.status !== "missing") {
        const link = document.createElement("a");
        link.href = new URL(entry.audio.path, siteBase).href;
        link.textContent = "🎧 收听本期音频 / Listen";
        status.appendChild(link);
        if (new URLSearchParams(location.search).get("play") === "1") link.click();
      } else if (entry && entry.audio && entry.audio.status === "missing") {
        status.textContent = "本期暂无音频。No audio available for this edition.";
      } else {
        status.textContent = "本期未收录音频链接。No indexed audio link for this edition.";
      }
    } catch (error) {
      status.textContent = "暂未取得本期音频信息。Audio information unavailable.";
    } finally {
      clearTimeout(timeout);
    }
  };
})();
