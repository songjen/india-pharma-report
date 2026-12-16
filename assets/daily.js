/* Shared home page for root, legacy English entry and all country directories. */
(function () {
  "use strict";
  // Resolve against this script, never against a country directory or a deployment hostname.
  const siteBase = new URL("../", document.currentScript.src);
  const siteURL = function (path) { return new URL(path, siteBase).href; };
  const relativePath = location.pathname.slice(siteBase.pathname.length);
  const isEnglish = new URLSearchParams(location.search).get("lang") === "en" ||
    (relativePath === "index-en.html" && new URLSearchParams(location.search).get("lang") !== "zh");
  const COUNTRIES = window.DAILY_COUNTRIES[isEnglish ? "en" : "zh"];
  const API = "https://api.github.com/repos/songjen/india-pharma-report/contents/reports";
  document.documentElement.lang = isEnglish ? "en" : "zh-CN";
  function countryFromURL() {
    const path = location.pathname.slice(siteBase.pathname.length);
    const match = path.match(/^(india|russia|brazil|uscn)\/(?:index\.html)?$/);
    return match ? match[1] : "india";
  }
  function countryURL(country, language) {
    const url = new URL(country + "/", siteBase);
    url.search = location.search;
    url.searchParams.delete("lang");
    if (language === "en") url.searchParams.set("lang", "en");
    return url.href;
  }
  function updateLanguageLinks(country) {
    const zh = document.getElementById("languageZh"), en = document.getElementById("languageEn");
    zh.href = countryURL(country, "zh"); en.href = countryURL(country, "en");
    zh.classList.toggle("active", !isEnglish); en.classList.toggle("active", isEnglish);
  }
  const englishCopy = {
  "🌍 国家：": "🌍 Country:",
  "🇮🇳 印度": "🇮🇳 India",
  "🇷🇺 俄罗斯": "🇷🇺 Russia",
  "🇧🇷 巴西": "🇧🇷 Brazil",
  "🇺🇸 美国对华合规": "🇺🇸 US–China Compliance",
  "最新日报": "LATEST REPORT",
  "加载中…": "Loading…",
  "最新一期 · 点击查看完整内容": "Latest edition · Click to view the full report",
  "👉 点击进入最新日报": "👉 Open Latest Report",
  "点击上方按钮查看最新一期完整日报": "Click the button above to view the latest full report",
  "📅 历史日报": "📅 Archive",
  "日期筛选：": "Filter by date:",
  ">打开<": ">Open<",
  "暂无历史日报": "No archived reports yet",
  "本页面由 <b>pharma-daily</b> 技能自动维护 · 日报存档于": "Maintained by the <b>pharma-daily</b> skill · Reports archived in",
  " 目录<br>": "<br>",
  "GitHub 仓库：": "Repository:"
};
  const tr = function (text) { return isEnglish ? englishCopy[text] : text; };
  document.body.innerHTML = `<div class="container">

  <header>
    <div class="top-switch">
      <a id="languageZh">中文</a>
      <a id="languageEn">EN</a>
    </div>
    <div class="country-selector">
      <label for="countrySelect">${tr("🌍 国家：")}</label>
      <select id="countrySelect">
        <option value="india">${tr("🇮🇳 印度")}</option>
        <option value="russia">${tr("🇷🇺 俄罗斯")}</option>
        <option value="brazil">${tr("🇧🇷 巴西")}</option>
        <option value="uscn">${tr("🇺🇸 美国对华合规")}</option>
      </select>
    </div>
    <h1 id="mainTitle"></h1>
    <p class="sub" id="mainSub"></p>
  </header>

  <div class="layout">
    <section class="today-card">
      <div class="today-badge">${tr("最新日报")}</div>
      <div class="today-date" id="todayDate">${tr("加载中…")}</div>
      <div class="today-desc">${tr("最新一期 · 点击查看完整内容")}</div>
      <a class="today-link" id="todayLink" target="_blank">${tr("👉 点击进入最新日报")}</a>
      <div class="today-tip">${tr("点击上方按钮查看最新一期完整日报")}</div>
    </section>
    <section class="history-panel">
      <h2>${tr("📅 历史日报")} <span class="badge" id="totalCount">—</span></h2>
      <div class="filter">
        <label for="dateSelect">${tr("日期筛选：")}</label>
        <select id="dateSelect">
          <option value="">${tr("加载中…")}</option>
        </select>
        <button id="openBtn" type="button" disabled>${isEnglish ? "Open" : "打开"}</button>
      </div>
      <ul class="history-list" id="historyList"></ul>
      <div class="empty" id="emptyTip" style="display:none">${tr("暂无历史日报")}</div>
      <div class="error" id="errBox" style="display:none"></div>
    </section>

  </div>
  <section class="clients-panel">
    <h2 id="clientsTitle"></h2>
    <div class="clients-tags" id="clientsTags"></div>
  </section>

  <footer>
    ${tr("本页面由 <b>pharma-daily</b> 技能自动维护 · 日报存档于")} <a href="https://github.com/songjen/india-pharma-report/tree/main/reports" style="color:#57606a">reports/</a>${tr(" 目录<br>")}
    ${tr("GitHub 仓库：")}<a href="https://github.com/songjen/india-pharma-report" style="color:#57606a">songjen/india-pharma-report</a>
  </footer>

</div>`;
  const select = document.getElementById("dateSelect");
  const openBtn = document.getElementById("openBtn");
  const listEl = document.getElementById("historyList");
  const emptyTip = document.getElementById("emptyTip");
  const errBox = document.getElementById("errBox");
  const todayDate = document.getElementById("todayDate");
  const todayLink = document.getElementById("todayLink");
  const totalCount = document.getElementById("totalCount");
  const countrySelect = document.getElementById("countrySelect");
  const mainTitle = document.getElementById("mainTitle");
  const mainSub = document.getElementById("mainSub");
  const clientsTitle = document.getElementById("clientsTitle");
  const clientsTags = document.getElementById("clientsTags");

  let loadVersion = 0;
  let filesPromise;

  function fmtDate(ymd) {
    if (!ymd || ymd.length !== 8) return ymd || "";
    return ymd.slice(0, 4) + "-" + ymd.slice(4, 6) + "-" + ymd.slice(6, 8);
  }

  function showErr(msg) {
    errBox.style.display = "block";
    errBox.textContent = "⚠️ " + msg;
  }

  function renderHeader(cfg) {
    mainTitle.innerHTML = cfg.flag + " " + cfg.title + '<span class="' + (isEnglish ? 'zh' : 'en') + '">' + (isEnglish ? cfg.titleZh : cfg.titleEn) + '</span>';
    mainSub.innerHTML = cfg.sub.replace("{clientCount}", cfg.clients.length);
    clientsTitle.textContent = "🎯 " + (cfg.clientsTitle || (isEnglish ? "Key Clients Tracked" : "重点追踪客户")) + (isEnglish ? " (" : "（") + cfg.clients.length + (isEnglish ? ")" : " 家）");
    clientsTags.innerHTML = "";
    cfg.clients.forEach(function (c) {
      var s = document.createElement("span");
      s.textContent = c;
      clientsTags.appendChild(s);
    });
  }

  async function load(countryKey) {
    const cfg = COUNTRIES[countryKey] || COUNTRIES.india;
    const version = ++loadVersion;
    countrySelect.value = countryKey;
    updateLanguageLinks(countryKey);
    document.title = cfg.title + " | Pharma Daily";
    renderHeader(cfg);

    todayLink.removeAttribute("href");
    todayLink.setAttribute("aria-disabled", "true");
    // 重置列表状态
    listEl.innerHTML = "";
    emptyTip.style.display = "none";
    errBox.style.display = "none";
    totalCount.textContent = "—";
    todayDate.textContent = (isEnglish ? "Loading\u2026" : "加载中…");
    select.innerHTML = '<option value="">' + (isEnglish ? "Loading\u2026" : "加载中…") + '</option>';
    select.disabled = true;
    openBtn.disabled = true;

    let files;
    try {
      // Reuse one listing, and ignore completions belonging to an older selection.
      if (!filesPromise) filesPromise = fetch(API, { headers: { "Accept": "application/vnd.github+json" } })
        .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
        .then(function (data) { if (!Array.isArray(data)) throw new Error("Unexpected response"); return data; })
        .catch(function (error) { filesPromise = null; throw error; });
      files = await filesPromise;
      if (version !== loadVersion) return;
    } catch (e) {
      if (version !== loadVersion) return;
      showErr((isEnglish ? "Failed to load archive: " : "历史日报列表加载失败：") + e.message);
      select.innerHTML = '<option value="">' + (isEnglish ? "Load failed" : "加载失败") + '</option>';
      return;
    }

    const items = files
      .filter(function (f) { return cfg.filePattern.test(f.name); })
      .map(function (f) {
        var m = f.name.match(cfg.filePattern);
        return {
          name: f.name,
          date: m ? m[1] : "",
          url: siteURL("viewer.html") + "?file=" + encodeURIComponent(f.name)
        };
      })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });

    if (!items.length) {
      emptyTip.style.display = "block";
      emptyTip.textContent = (isEnglish ? "No archived " + cfg.title + " reports yet" : "暂无" + cfg.title + "存档");
      totalCount.textContent = "0";
      todayDate.textContent = "—";
      return;
    }

    totalCount.textContent = items.length + (isEnglish ? (items.length === 1 ? " issue" : " issues") : " 期");
    const today = items[0];

    todayDate.textContent = fmtDate(today.date);
    todayLink.href = today.url;
    todayLink.removeAttribute("aria-disabled");

    const options = items.slice(1);
    if (!options.length) {
      select.innerHTML = '<option value="">' + (isEnglish ? "No archived issues" : "暂无历史日报") + '</option>';
      emptyTip.style.display = "block";
      emptyTip.textContent = (isEnglish ? "No earlier archived issues" : "暂无更早的历史日报");
    } else {
      select.innerHTML = '<option value="">' + (isEnglish ? "Select a date\u2026" : "请选择日期…") + '</option>';
      options.forEach(function (it) {
        var opt = document.createElement("option");
        opt.value = it.url;
        opt.textContent = fmtDate(it.date);
        select.appendChild(opt);
      });
      select.disabled = false;
      openBtn.disabled = false;
    }

    items.forEach(function (it) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = it.url;
      a.target = "_blank";
      var d = document.createElement("span");
      d.className = "d";
      d.textContent = fmtDate(it.date);
      var arrow = document.createElement("span");
      arrow.className = "arrow";
      arrow.textContent = "→";
      a.appendChild(d);
      a.appendChild(arrow);
      li.appendChild(a);
      listEl.appendChild(li);
    });
  }

  openBtn.addEventListener("click", function () {
    var v = select.value;
    if (v) window.open(v, "_blank");
  });
  select.addEventListener("change", function () {
    if (select.value) openBtn.disabled = false;
  });

  countrySelect.addEventListener("change", function () {
    const country = countrySelect.value;
    history.pushState(null, "", countryURL(country, isEnglish ? "en" : "zh"));
    load(country);
  });
  window.addEventListener("popstate", function () { load(countryFromURL()); });
  load(countryFromURL());
})();
