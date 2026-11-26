(function () {
  "use strict";

  var DATA = window.UI_ATLAS || [];
  var TERMS = window.UI_ATLAS_TERMS || {};
  var PAGE = 60;

  var KIND_LABELS = {
    "design-system": "Design System",
    headless: "Headless / Primitives",
    "tailwind-kit": "Tailwind Kit",
    "css-framework": "CSS Framework",
    chart: "Chart",
    icon: "Icon",
    animation: "Animation / 3D",
    table: "Table / Data Grid",
    form: "Form & Input",
    overlay: "Modal & Menu",
    notification: "Notification / Toast",
    editor: "Editor",
    media: "Media / List",
    tour: "Tour / Onboarding",
    upload: "File Upload",
    date: "Date & Calendar",
    admin: "Admin Template",
    mobile: "Mobile / Native",
    ai: "AI Interface"
  };
  var KIND_ORDER = Object.keys(KIND_LABELS);
  var FW_LABELS = {
    react: "React",
    preact: "Preact",
    vue: "Vue",
    svelte: "Svelte",
    angular: "Angular",
    solid: "Solid",
    vanilla: "Vanilla",
    wc: "Web Comp.",
    native: "RN",
    any: "Agnostic",
    multi: "Multi"
  };
  var STYLE_LABELS = {
    headless: "Headless",
    styled: "Styled",
    "css-in-js": "CSS-in-JS",
    tailwind: "Tailwind",
    scss: "SCSS",
    css: "CSS"
  };

  var state = { q: "", kind: "", fw: "", style: "", source: "", sort: "popular", shown: PAGE };
  var compatOf = function (item) { return item.compat || item.fw || []; };

  var el = {
    q: document.getElementById("q"),
    fw: document.getElementById("fw"),
    style: document.getElementById("style"),
    source: document.getElementById("source"),
    sort: document.getElementById("sort"),
    reset: document.getElementById("reset"),
    emptyReset: document.getElementById("empty-reset"),
    chips: document.getElementById("kind-chips"),
    grid: document.getElementById("grid"),
    empty: document.getElementById("empty"),
    count: document.getElementById("result-count"),
    stats: document.getElementById("stats"),
    totalLabel: document.getElementById("total-label"),
    loadMore: document.getElementById("load-more"),
    dialog: document.getElementById("detail"),
    detailBody: document.getElementById("detail-body"),
    closeDetail: document.getElementById("close-detail")
  };

  function esc(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function lower(value) {
    return String(value).toLocaleLowerCase("en");
  }

  function installCommand(item) {
    if (item.install) return item.install;
    if (item.npm) return "npm i " + item.npm;
    return "Visit the source site → copy";
  }

  function searchable(item) {
    return lower(
      [item.name, item.desc, item.npm || "", (item.tags || []).join(" "), (item.kinds || []).join(" ")].join(" ")
    );
  }

  function expandedKinds(query) {
    var needle = lower(query);
    var kinds = {};
    Object.keys(TERMS).forEach(function (key) {
      if (needle.indexOf(lower(key)) === -1) return;
      TERMS[key].forEach(function (kind) { kinds[kind] = true; });
    });
    return kinds;
  }

  function byName(a, b) {
    return a.name.localeCompare(b.name, "en");
  }

  function byPopular(a, b) {
    var ac = a.auto ? 1 : 0;
    var bc = b.auto ? 1 : 0;
    if (ac !== bc) return ac - bc;
    if (!!b.popular !== !!a.popular) return b.popular ? 1 : -1;
    if ((b.rank || 0) !== (a.rank || 0)) return (b.rank || 0) - (a.rank || 0);
    return byName(a, b);
  }

  function byDownloads(a, b) {
    if ((b.rank || 0) !== (a.rank || 0)) return (b.rank || 0) - (a.rank || 0);
    return byName(a, b);
  }

  function filtered() {
    var q = lower(state.q.trim());
    var expanded = expandedKinds(q);
    var list = DATA.filter(function (item) {
      if (state.kind && item.kinds.indexOf(state.kind) === -1) return false;
      if (state.fw && compatOf(item).indexOf(state.fw) === -1) return false;
      if (state.style && item.style !== state.style) return false;
      if (state.source === "curated" && item.auto) return false;
      if (state.source === "npm" && !item.auto) return false;
      if (q && searchable(item).indexOf(q) === -1 &&
          !item.kinds.some(function (kind) { return expanded[kind]; })) return false;
      return true;
    });
    list.sort(state.sort === "name" ? byName : state.sort === "downloads" ? byDownloads : byPopular);
    return list;
  }

  function renderStats() {
    var curated = DATA.filter(function (i) { return !i.auto; }).length;
    var auto = DATA.length - curated;
    el.stats.innerHTML =
      "<span><b>" + DATA.length.toLocaleString("en-US") + "</b> packages</span>" +
      "<span><b>" + curated + "</b> hand-picked</span>" +
      "<span><b>" + auto.toLocaleString("en-US") + "</b> npm scan</span>" +
      "<span><b>100%</b> free</span>";
    if (el.totalLabel) el.totalLabel.textContent = DATA.length.toLocaleString("en-US");
  }

  function renderChips() {
    var counts = {};
    DATA.forEach(function (item) {
      item.kinds.forEach(function (kind) { counts[kind] = (counts[kind] || 0) + 1; });
    });
    var kinds = KIND_ORDER.filter(function (kind) { return counts[kind]; });
    var html = '<button class="chip' + (state.kind ? "" : " active") + '" data-kind="" type="button">All <b>' + DATA.length + "</b></button>";
    kinds.forEach(function (kind) {
      html += '<button class="chip' + (state.kind === kind ? " active" : "") + '" data-kind="' + kind + '" type="button">' +
        esc(KIND_LABELS[kind]) + " <b>" + counts[kind] + "</b></button>";
    });
    el.chips.innerHTML = html;
  }

  function cardHTML(item) {
    var tags = (item.tags || []).slice(0, 3).map(function (tag) {
      return '<span class="tag">' + esc(tag) + "</span>";
    }).join("");
    var fws = compatOf(item).slice(0, 3).map(function (fw) {
      return '<span class="fw">' + esc(FW_LABELS[fw] || fw) + "</span>";
    }).join("") + (item.style ? '<span class="fw">' + esc(STYLE_LABELS[item.style] || item.style) + "</span>" : "");
    var npmLink = item.npm
      ? '<a href="https://www.npmjs.com/package/' + esc(item.npm) + '" target="_blank" rel="noopener" data-stop="1">npm ↗</a>'
      : "";
    var badge = item.auto
      ? '<span class="src npm" title="npm registry scan">npm</span>'
      : '<span class="src curated">curated</span>';
    if (item.deprecated) badge += '<span class="src npm" title="Deprecated">⚠</span>';
    return '<article class="card" tabindex="0" role="button" data-slug="' + esc(item.slug) + '" aria-label="' + esc(item.name) + ' details">' +
      '<div class="card-top"><h3>' + esc(item.name) + (item.popular ? ' <span class="star" title="Popular pick">★</span>' : "") + "</h3>" + badge + "</div>" +
      '<p class="desc">' + esc(item.desc) + "</p>" +
      '<div class="card-tags">' + tags + "</div>" +
      '<div class="card-foot"><div class="fw-list">' + fws + "</div>" +
      '<div class="card-links"><a href="' + esc(item.url) + '" target="_blank" rel="noopener" data-stop="1">Site ↗</a>' + npmLink + "</div></div>" +
      "</article>";
  }

  function render() {
    var all = filtered();
    var visible = all.slice(0, state.shown);
    el.grid.innerHTML = visible.map(cardHTML).join("");
    el.empty.hidden = all.length > 0;
    el.count.innerHTML = all.length > visible.length
      ? "Showing the first <b>" + visible.length + "</b> of <b>" + all.length.toLocaleString("en-US") + "</b> packages"
      : "<b>" + all.length.toLocaleString("en-US") + "</b> packages" + (state.kind ? " · " + esc(KIND_LABELS[state.kind]) : "");
    el.loadMore.hidden = all.length <= state.shown;
    el.loadMore.textContent = "Show more (+" + Math.min(PAGE, all.length - state.shown) + ")";
  }

  function refresh() {
    renderChips();
    render();
  }

  function openDetail(slug) {
    var item = DATA.filter(function (i) { return i.slug === slug; })[0];
    if (!item) return;
    var rows = [
      ["Category", item.kinds.map(function (k) { return KIND_LABELS[k] || k; }).join(", ")],
      ["Compatibility", compatOf(item).map(function (fw) { return FW_LABELS[fw] || fw; }).join(", ")],
      ["Style / Language", [STYLE_LABELS[item.style] || item.style || "—", (item.langs || []).join("/")].filter(Boolean).join(" · ")],
      ["Version", item.version || "—"],
      ["Source", item.auto ? "npm scan" : "hand-picked"],
      ["License", esc(item.license || "free") + (item.licenseStatus === "custom" ? ' <span class="muted">(custom — usage terms apply)</span>' : "")],
      ["npm", item.npm ? "<code>" + esc(item.npm) + "</code>" : "No package (copy-paste)"]
    ];
    if (item.auto && item.rank) rows.push(["Weekly downloads", "~" + item.rank.toLocaleString("en-US")]);
    el.detailBody.innerHTML =
      '<h2>' + esc(item.name) + "</h2>" +
      '<p class="d-desc">' + esc(item.desc) + "</p>" +
      '<div class="install-box"><code>' + esc(installCommand(item)) + '</code><button class="copy" type="button" data-copy="' + esc(installCommand(item)) + '">Copy</button></div>' +
      '<dl class="d-rows">' + rows.map(function (row) {
        return '<div class="d-row"><dt>' + row[0] + "</dt><dd>" + row[1] + "</dd></div>";
      }).join("") + "</dl>" +
      '<div class="detail-actions">' +
      '<a class="btn primary" href="' + esc(item.url) + '" target="_blank" rel="noopener">Go to documentation ↗</a>' +
      (item.npm ? '<a class="btn" href="https://www.npmjs.com/package/' + esc(item.npm) + '" target="_blank" rel="noopener">npm page</a>' : "") +
      "</div>";
    if (typeof el.dialog.showModal === "function") el.dialog.showModal();
    else el.dialog.setAttribute("open", "");
  }

  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(value);
    var area = document.createElement("textarea");
    area.value = value;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
    return Promise.resolve();
  }

  function rerender() {
    state.shown = PAGE;
    render();
  }

  el.chips.addEventListener("click", function (event) {
    var chip = event.target.closest(".chip");
    if (!chip) return;
    state.kind = chip.getAttribute("data-kind");
    refresh();
    rerender();
  });

  el.q.addEventListener("input", function () {
    state.q = el.q.value;
    rerender();
  });

  el.fw.addEventListener("change", function () { state.fw = el.fw.value; rerender(); });
  el.style.addEventListener("change", function () { state.style = el.style.value; rerender(); });
  el.source.addEventListener("change", function () { state.source = el.source.value; rerender(); });
  el.sort.addEventListener("change", function () { state.sort = el.sort.value; rerender(); });

  el.loadMore.addEventListener("click", function () {
    state.shown += PAGE;
    render();
  });

  function resetAll() {
    state = { q: "", kind: "", fw: "", style: "", source: "", sort: "popular", shown: PAGE };
    el.q.value = "";
    el.fw.value = "";
    el.style.value = "";
    el.source.value = "";
    el.sort.value = "popular";
    refresh();
    render();
  }

  el.reset.addEventListener("click", resetAll);
  el.emptyReset.addEventListener("click", resetAll);

  el.grid.addEventListener("click", function (event) {
    if (event.target.closest("[data-stop]")) return;
    var card = event.target.closest(".card");
    if (card) openDetail(card.getAttribute("data-slug"));
  });

  el.grid.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var card = event.target.closest(".card");
    if (!card) return;
    event.preventDefault();
    openDetail(card.getAttribute("data-slug"));
  });

  el.dialog.addEventListener("click", function (event) {
    var copy = event.target.closest("[data-copy]");
    if (copy) {
      copyText(copy.getAttribute("data-copy")).then(function () {
        copy.textContent = "Copied";
        copy.classList.add("done");
        setTimeout(function () {
          copy.textContent = "Copy";
          copy.classList.remove("done");
        }, 1600);
      });
      return;
    }
    if (event.target === el.dialog) el.dialog.close();
  });

  el.closeDetail.addEventListener("click", function () { el.dialog.close(); });

  document.addEventListener("keydown", function (event) {
    if (event.key === "/" && document.activeElement !== el.q) {
      event.preventDefault();
      el.q.focus();
    }
  });

  renderStats();
  refresh();
})();
