const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog"),
  opts = new URLSearchParams(location.search);
let big = opts.get("size") === "1000",
  light = opts.get("theme") === "light",
  journal = false,
  scene,
  selected = 0,
  open = false,
  q = "",
  reverse = false,
  small = matchMedia("(max-width:760px)");
const all = fiction.concat(extended),
  ds = () => (big ? all : fiction);
const icon = (k) =>
  k ? `<svg viewBox="0 0 24 24" aria-hidden=true>${icons[k]}</svg>` : "";
const btn = (a, k, t, only = false, attr = "") =>
  `<button data-action="${a}" aria-label="${t}" data-tip="${t}" ${attr}>${icon(k)}${only ? "" : "<span>" + t + "</span>"}</button>`;
const fmt = (d, parts = { month: "long", day: "numeric", year: "numeric" }) =>
  new Date(d.date + "T12:00").toLocaleDateString("en-US", parts);
const period = (d) => fmt(d, { month: "long", year: "numeric" });
const matches = () =>
  ds()
    .filter((d) =>
      [d.title, d.text, d.people, d.places, d.themes, d.date]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
    )
    .map((d) => ds().indexOf(d))
    .sort((a, b) => (reverse ? b - a : a - b));
const neighbors = (d) =>
  nearest(d, ds())
    .filter((n) => n.manual || n.score > 0.09)
    .slice(0, 6);
Object.assign(icons, {
  mark: '<path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4.6"/><path fill="currentColor" stroke="none" d="M12 7.4a4.6 4.6 0 1 0 4.6 4.6A4.6 4.6 0 0 1 12 7.4"/>',
  restore: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  index:
    '<path d="M8 5h13M8 12h13M8 19h13M3 5h.4M3 12h.4M3 19h.4" stroke-width="2"/>',
  journal:
    '<rect x="4" y="2.8" width="16" height="18.4" rx="2.5"/><path d="M8 3v18M12 7h5"/>',
  moon: '<path d="M21 14a9.4 9.4 0 0 1-11-11A9.25 9.25 0 1 0 21 14Z"/>',
  down: '<path d="m7 10 5 5 5-5"/>',
  left: '<path d="m14 6-6 6 6 6"/>',
  sort: '<path d="M4 6h15M4 12h10M4 18h5"/>',
  sky: '<circle cx="12" cy="12" r="3"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
});
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let indexed = false,
  searching = false,
  timeline = false,
  fold,
  preview,
  tipTimer,
  shown;
const shortcuts = {
  record: "N",
  map: "1",
  journal: "2",
  index: "I",
  search: "/",
  prev: "[",
  next: "]",
  close: "Esc",
  fit: "F",
  resetView: "R",
  time: "T",
};
const control = (a, k, t) => btn(a, k, t, true);
const mark = `<button class="wordmark" data-action="menu" aria-label="Archive menu" aria-haspopup="dialog">${icon("mark")}<strong>ONEIR</strong>${icon("down")}</button>`;
const finder = `<label class="finder">${icon("search")}<input type="search" autocomplete="off" placeholder="Search dreams" aria-label="Search dreams"></label>`;
const pager =
  control("prev", "left", "Previous dream") +
  control("next", "chevron-right", "Next dream");

function mount() {
  scene?.dispose();
  open = journal = indexed = searching = timeline = false;
  q = "";
  selected = 0;
  main.innerHTML = `<div id="world"><canvas id="map"></canvas><canvas id="touch" tabindex="0" aria-label="Dream map. Drag to orbit. Use the bracket keys to select a dream."></canvas>
 <div id="regions"></div><div class="meta"><b>${ds().length.toLocaleString("en")} dreams</b><span>Fictional archive</span><select aria-label="Color dreams by" id="colorBy"><option value="place">Neighborhood</option><option value="time">Chronology</option><option value="emotion">Emotion</option></select><div id="key"></div></div>
 <div class="zoom plate">${btn("back", "arrow-left", "Previous view", true, "id=previous hidden") + control("plus", "plus", "Zoom in") + control("minus", "minus", "Zoom out") + control("fit", "focus", "Fit all") + control("resetView", "restore", "Reset view")}</div>
 <aside id="index" class="plate" inert><header><h2>Dream index</h2>${control("sort", "sort", "Reverse order") + control("index", "x", "Close index")}</header><div class="entries"></div></aside>
 <div id="lookup" class="plate">${control("search", "search", "Search dreams")}<input type="search" autocomplete="off" aria-label="Search dreams" placeholder="Search dreams"><kbd>/</kbd><div id="results"></div></div>
 <section id="reader" class="plate" inert aria-label="Selected dream"></section></div>
 <section id="library" inert><aside><header><h2>Journal</h2>${btn("sort", "sort", "Newest first")}</header>${finder}<div class="entries"></div></aside><div id="paper"></div></section>
 ${mark}
 <nav class="plate" aria-label="Archive navigation"><div class="switch"><i></i>${btn("map", "orbit", "Explore") + btn("journal", "journal", "Journal")}</div><div class="extras">${btn("index", "index", "Index") + btn("time", "calendar-days", "Timeline")}</div>${btn("record", "feather", "Record")}</nav>
 <div id="tip" role="tooltip"></div>`;
  document.body.className = light ? "light" : "";
  scene = field({
    canvas: $("#map"),
    overlay: $("#touch"),
    records: ds(),
    prefs: {
      plane: showGrid ? "On" : "Off",
      opacity: 1.75,
      rail: 0,
      bottom: 0,
    },
    title: (d) => d.title,
    related: neighbors,
    pick: (d) => pick(ds().indexOf(d)),
    review: (d) => pick(ds().indexOf(d)),
  });
  const nav = $("nav");
  $("#colorBy").onchange = (e) => scene.colorBy(e.target.value);
  function expand() {
    clearTimeout(fold);
    nav.classList.add("expanded");
  }
  function collapse() {
    clearTimeout(fold);
    fold = setTimeout(() => {
      if (!nav.matches(":hover") && !nav.querySelector(":focus-visible"))
        nav.classList.remove("expanded");
    }, 420);
  }
  nav.onpointerenter = expand;
  nav.onfocusin = expand;
  nav.onpointerleave = collapse;
  nav.onfocusout = collapse;
  $("#lookup input").onfocus = () => search(true);
  $("#lookup input").oninput = (e) => {
    q = e.target.value;
    search(true);
  };
  $("#lookup input").onkeydown = (e) => {
    if (q.trim() && e.key === "Enter" && matches().length) pick(matches()[0]);
  };
  $("#results").onfocusin = (e) => {
    clearTimeout(preview);
    const i = e.target.dataset.action?.split(":")[1];
    if (i) preview = setTimeout(() => scene.preview(ds()[+i]), 180);
  };
  $("#library input").oninput = (e) => {
    q = e.target.value;
    refreshJournal(true);
  };
  $("#touch").addEventListener("pointerdown", () => search(false));
  sync();
}
function sync() {
  document.body.classList.toggle("plain", !separator);
  document.body.classList.toggle("wide", wide);
  scene.frameIndex(indexed && !journal);

  for (let [key, val] of Object.entries({
    journal,
    open,
    indexed,
    searching,
    timeline,
    light,
  }))
    document.body.classList.toggle(key, val);
  for (let [id, val] of Object.entries({
    world: !journal,
    reader: open && !journal,
    index: indexed,
    library: journal,
  }))
    $("#" + id).inert = !val;
  for (let [a, v] of Object.entries({
    map: !journal,
    journal,
    index: indexed,
    time: timeline,
  }))
    $('nav [data-action="' + a + '"]').setAttribute("aria-pressed", v);
}
function list(ids, compact = false) {
  let last = "";
  return (
    ids
      .map((i) => {
        let d = ds()[i],
          m = period(d),
          heading = m === last ? "" : `<h3>${m}</h3>`;
        last = m;
        return (
          heading +
          `<button data-action="pick:${i}" class="entry" aria-current="${i === selected && (journal || open)}"><time>${d.date.slice(-2)}<small>${fmt(d, { weekday: "short" })}</small></time><div><b>${d.title}</b>${compact ? "" : `<small>${d.text.slice(0, 120)}</small>`}</div></button>`
        );
      })
      .join("") || '<p class="empty">No matching dreams</p>'
  );
}
function search(on) {
  if (journal) return;
  clearTimeout(preview);
  scene.cancelPreview();
  searching = on;
  if (on) {
    indexed = false;
    if (small.matches) {
      closeReader();
    }
    const ids = q.trim() ? matches() : [];
    $("#results").innerHTML = q.trim()
      ? results(ids, q)
      : btn("ask", "search", "Ask the archive");

    scene.highlight(q ? ids.map((i) => ds()[i]) : []);
  } else {
    q = "";
    $("#lookup input").value = "";
    $("#lookup input").blur();
    scene.highlight([]);
  }
  sync();
}
function renderIndex() {
  $("#index .entries").innerHTML = list(matches(), true);
  $("#index [aria-current=true]")?.scrollIntoView({ block: "nearest" });
}
function renderStory() {
  const d = ds()[selected],
    panel = journal ? $("#paper") : $("#reader");
  const relations = neighbors(d),
    date = fmt(d, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  panel.innerHTML = `<header>${journal ? btn("list", "left", "Journal") : control("close", "x", "Close dream")}<div class="pages">${pager}</div>${control("edit", "pencil", "Edit dream")}${journal ? btn("locate", "orbit", "Show on map") : btn("journal", "journal", "Journal")}</header>
 <article><div class="dateline"><time>${date}</time></div><h1>${d.title}</h1>
 <div class="prose">${d.text
   .split(/\n+/)
   .map((t) => "<p>" + t + "</p>")
   .join("")}</div>
 <div class="endmark">${icon("mark")}</div>
 ${[
   ["People", d.people],
   ["Places", d.places],
   ["Themes", d.themes],
   ["Feeling", d.during],
 ]
   .filter((x) => x[1])
   .map(([k, v]) => `<div class="note"><span>${k}</span>${v}</div>`)
   .join("")}
 ${relations.length ? `<details ${journal ? "" : "open"}><summary>Related dreams　${relations.length}</summary>${relations.map((n) => `<button class="connection" data-action="pick:${ds().indexOf(n.x)}"><div>${n.x.title}<small>${n.manual ? "Confirmed connection" : n.shared[0] || "Similar description"}</small></div>${icon("chevron-right")}</button>`).join("")}</details>` : ""}</article>`;
  panel.scrollTop = 0;
  if (!reduce.matches)
    panel.querySelector("article").animate(
      [
        { opacity: 0.2, transform: "translateY(5px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 255, easing: "ease-out" },
    );
}
function refreshJournal(filter = false) {
  let ids = matches();
  if (!ids.includes(selected) && ids.length) selected = ids[0];
  $("#library .entries").innerHTML = list(ids);
  if (ids.length) renderStory();
  else $("#paper").innerHTML = "";
  if (!filter)
    $("#library [aria-current=true]")?.scrollIntoView({ block: "nearest" });
}
function pick(i) {
  if (!ds()[i]) return;
  selected = i;
  if (journal) {
    if (!matches().includes(i)) {
      q = "";
      $("#library input").value = "";
      refreshJournal();
    }
    document.body.classList.add("reading");
    $("#library [aria-current=true]")?.setAttribute("aria-current", "false");
    let row = $('#library [data-action="pick:' + i + '"]');
    row?.setAttribute("aria-current", "true");
    row?.scrollIntoView({ block: "nearest" });
    renderStory();
    return;
  }
  search(false);
  if (small.matches || innerWidth < 1150) indexed = false;
  open = true;
  renderStory();
  sync();
  scene.select(ds()[i]);
  if (indexed) renderIndex();
}
function closeReader() {
  if (!open) return;
  open = false;
  scene.close();
  sync();
  if (indexed) renderIndex();
}
function navigate(to, locate = false) {
  if (to === journal) {
    if (!to) {
      closeReader();
      scene.fit();
    }
    return;
  }
  const fromReader = open;
  const apply = () => {
    if (!journal) search(false);
    q = "";
    $("#library input").value = "";
    journal = to;
    indexed = false;
    document.body.classList.toggle("reading", journal && fromReader);
    if (journal) refreshJournal();
    else if (locate || fromReader) pick(selected);
    sync();
  };
  if (document.startViewTransition && !reduce.matches)
    document.startViewTransition(apply);
  else apply();
}
function act(a) {
  hideTip();
  if (panelAction(a)) return;

  if (dlg.open) dlg.close();
  if (a.startsWith("size:")) {
    big = a === "size:1000";
    mount();
    return;
  }
  if (a.startsWith("pick:")) return pick(+a.split(":")[1]);

  if (a === "theme") {
    light = !light;
    sync();
    scene.highlight([]);
  }
  if (a === "search") {
    if (small.matches) closeReader();
    search(true);
    $("#lookup input").focus();
  }
  if (a === "index" && !journal) {
    search(false);
    if (!indexed && innerWidth < 1150) closeReader();
    indexed = !indexed;
    if (indexed) renderIndex();
    sync();
  }
  if (a === "close") closeReader();
  if (a === "list") document.body.classList.remove("reading");
  if (a === "journal" || a === "map" || a === "locate")
    navigate(a === "journal", a === "locate");
  if (a === "sort") {
    reverse = !reverse;
    $("#library [data-action=sort] span").textContent = reverse
      ? "Oldest first"
      : "Newest first";
    if (journal) refreshJournal(true);
    else renderIndex();
  }
  if (a === "prev" || a === "next") {
    let ids = matches();
    pick(
      ids[
        (ids.indexOf(selected) + (a === "next" ? 1 : -1) + ids.length) %
          ids.length
      ],
    );
  }
  if (a === "resetView") {
    search(false);
    indexed = false;
    closeReader();
    sync();
    scene.reset();
  }
  if (a === "fit") {
    search(false);
    indexed = false;
    sync();
    closeReader();
    scene.fit();
  }
  if (a === "back") {
    closeReader();
    scene.back();
  }
  if (a === "time") {
    search(false);
    closeReader();
    timeline = scene.toggle();
    sync();
  }
  if (a === "plus" || a === "minus") scene.zoom(a === "plus" ? 1.32 : 1 / 1.32);
}
function hideTip() {
  clearTimeout(tipTimer);
  $("#tip").hidden = true;
}
document.onpointerover = (e) => {
  const b = e.target.closest("[data-tip]");
  if (!b || dlg.open || b.contains(e.relatedTarget)) return;
  hideTip();
  tipTimer = setTimeout(() => {
    const r = b.getBoundingClientRect(),
      tip = $("#tip"),
      key = shortcuts[b.dataset.action];
    tip.textContent = b.dataset.tip + (key ? "　" + key : "");
    tip.hidden = false;
    tip.style.left =
      Math.max(
        6,
        Math.min(
          innerWidth - tip.offsetWidth - 6,
          r.left + r.width / 2 - tip.offsetWidth / 2,
        ),
      ) + "px";
    tip.style.top = (r.top > 65 ? r.top - 38 : r.bottom + 7) + "px";
  }, 550);
};
document.onpointerout = (e) => {
  const b = e.target.closest("[data-tip]");
  if (b && !b.contains(e.relatedTarget)) hideTip();
};
document.onclick = (e) => {
  let b = e.target.closest("[data-action]");
  if (b) act(b.dataset.action);
};
document.onkeydown = (e) => {
  if (dlg.open) return;
  if (e.metaKey || e.altKey || e.ctrlKey) return;
  if (e.key === "Escape") {
    if (journal && e.target.tagName === "INPUT") {
      e.target.blur();
      return;
    }
    if (searching) search(false);
    else if (indexed) act("index");
    else if (journal && document.body.classList.contains("reading"))
      act("list");
    else if (journal) act("map");
    else closeReader();
    return;
  }
  if (searching && ["ArrowUp", "ArrowDown"].includes(e.key)) {
    e.preventDefault();
    let items = [...document.querySelectorAll("#results button")];
    items[
      (items.indexOf(e.target) +
        (e.key === "ArrowDown" ? 1 : -1) +
        items.length) %
        items.length
    ]?.focus();
    return;
  }
  if (["INPUT", "SELECT"].includes(e.target.tagName)) return;
  if (journal && ["ArrowDown", "ArrowUp"].includes(e.key)) {
    e.preventDefault();
    act(e.key === "ArrowDown" ? "next" : "prev");
    return;
  }
  if (e.key === "/") {
    e.preventDefault();
    if (journal) $("#library input").focus();
    else act("search");
    return;
  }
  if (e.target === $("#touch") && ["[", "]"].includes(e.key)) return;
  let a = Object.keys(shortcuts).find(
    (k) => shortcuts[k].toLowerCase() === e.key.toLowerCase(),
  );
  if (a && (!journal || ["map", "prev", "next", "record"].includes(a))) act(a);
};
function buckets(ds, k) {
  let m = new Map();
  for (let d of ds) {
    let values = k === "inferred" ? concepts(d) : split(d[k]);
    if (k === "pairs") {
      let names = split(d.people).sort();
      values = names.flatMap((n, i) =>
        names.slice(i + 1).map((b) => n + " + " + b),
      );
    }
    for (let v of values) {
      if (!m.has(v)) m.set(v, []);
      m.get(v).push(d);
    }
  }
  return [...m].sort((a, b) => b[1].length - a[1].length);
}
const esc = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pages = {
  connections: ["network", "Connections"],
  insights: ["chart-no-axes-column", "Insights"],
  reports: ["file-text", "Reports"],
  ask: ["search", "Ask the archive"],
  settings: ["settings", "Settings"],
  archives: ["book-open", "Switch archive"],
};
let separator = true,
  showGrid = true,
  wide = false;
function results(ids, query) {
  return (
    ids
      .slice(0, 32)
      .map((i) => {
        const d = ds()[i],
          key = ["title", "text", "people", "places", "themes", "date"].find(
            (k) => d[k]?.toLowerCase().includes(query.toLowerCase()),
          );
        const pos = Math.max(
          0,
          d.text.toLowerCase().indexOf(query.toLowerCase()) - 37,
        );
        return `<button class="result" data-action="pick:${i}"><small>${fmt(d)} · ${key === "text" ? "Passage" : key === "title" ? "Title" : esc(key)} match</small><b>${esc(d.title)}</b><span>${pos ? "…" : ""}${esc(d.text.slice(pos, pos + 124))}…</span></button>`;
      })
      .join("") || '<p class="empty">No matching dreams</p>'
  );
}
function windowView(name, title, html) {
  dlg.className = name;
  dlg.setAttribute("aria-label", title);
  dlg.innerHTML = `<header>${name === "menu" || name === "editor" ? "" : control("menu", "left", "Archive menu")}<h2>${title}</h2>${control("dismiss", "x", "Close")}</header>${html}`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function menu() {
  windowView(
    "menu",
    "ONEIR",
    Object.entries(pages)
      .map(([id, [ic, t]]) => btn(id, ic, t))
      .join("") +
      "<hr><small>Fictional archive · " +
      ds().length +
      " dreams</small><small>Explore 1　 Journal 2　 Record N</small>",
  );
}
function editor(edit) {
  const d = edit ? ds()[selected] : {};
  windowView(
    "editor",
    edit ? "Edit dream" : "Record a dream",
    `<form id="write">
 <div class="editbar"><input type=date aria-label="Dream date" value="${d.date || new Date().toLocaleDateString("sv-SE")}"><span>Fictional workspace · Preview only</span></div>
 <input aria-label="Title" placeholder="Untitled dream" maxlength="200" value="${esc(d.title)}">
 <textarea aria-label="Narrative" placeholder="What do you remember?" required>${esc(d.text)}</textarea>
 <details><summary>Details and reflections</summary>${["people", "places", "themes", "during", "notes"].map((k) => `<label>${k === "during" ? "Feeling" : k}<input value="${esc(d[k])}"></label>`).join("")}</details>
 <footer><output aria-live="polite">Nothing will be saved</output><button>Preview</button></footer></form><article id="proof" hidden></article>`,
  );
  const form = $("#write");
  form.onsubmit = (e) => {
    e.preventDefault();
    const proof = $("#proof");
    proof.innerHTML = `<time>${esc(form.elements[0].value)}</time><h1>${esc(form.elements[1].value || "Untitled dream")}</h1><p>${esc(form.elements[2].value)}</p>${Array.from(
      form.querySelectorAll("label"),
    )
      .filter((l) => l.firstElementChild.value)
      .map(
        (l) =>
          "<small>" +
          esc(l.textContent) +
          " · " +
          esc(l.firstElementChild.value) +
          "</small>",
      )
      .join(
        "",
      )}${btn("resume", "pencil", "Continue writing")}<small>Preview only · Closing discards changes</small>`;
    form.hidden = true;
    proof.hidden = false;
    dlg.scrollTop = 0;
  };
  form.oninput = () =>
    (form.querySelector("output").textContent = "Unsaved preview");
  form.querySelector("textarea").focus();
}
function sources(rows) {
  return rows
    .map(
      (d) =>
        `<button class="source" data-action="pick:${ds().indexOf(d)}"><time>${fmt(d)}</time><b>${esc(d.title)}</b>${icon("chevron-right")}</button>`,
    )
    .join("");
}
function connections() {
  windowView(
    "connections",
    "Connections",
    `<div class="split"><section><select aria-label="Label type" id="kind">${["people", "places", "objects", "themes", "during"].map((k) => `<option value="${k}">${k === "during" ? "Emotions" : k[0].toUpperCase() + k.slice(1)}</option>`).join("")}</select><div id="names"></div></section><article id="mentions"></article></div>`,
  );
  const update = () => {
    const k = $("#kind").value,
      rows = buckets(ds(), k);
    $("#names").innerHTML = rows
      .map(
        ([name, items], i) =>
          `<button data-row="${i}">${esc(name)}<small>${items.length}</small></button>`,
      )
      .join("");
    function show(i) {
      const [name, items] = rows[i],
        others = buckets(items, k === "places" ? "people" : "places").slice(
          0,
          4,
        );
      $("#names")
        .querySelectorAll("button")
        .forEach((b, j) => b.setAttribute("aria-current", i === j));
      $("#mentions").innerHTML =
        `<small>Shared label · ${items.length} appearances</small><h1>${esc(name)}</h1>
 ${others.length ? `<div class="tree"><b>${esc(name)}</b><div>${others.map(([v, a]) => `<span>${esc(v)} · ${a.length}</span>`).join("")}</div></div>` : ""}
 <h3>Recorded appearances</h3>${sources(items)}`;
      $("#mentions").scrollTop = 0;
    }
    $("#names").onclick = (e) => {
      let b = e.target.closest("button");
      if (b) show(+b.dataset.row);
    };
    if (rows.length) show(0);
  };
  $("#kind").onchange = update;
  update();
}
function insights() {
  windowView(
    "insights",
    "Insights",
    `<article><select aria-label="Date range"><option value="6">Last 6 recorded months</option><option value="12">Last 12 recorded months</option><option value="48">All recorded months</option></select><div id="frequency"></div><div id="evidence"></div></article>`,
  );
  const range = dlg.querySelector("select");
  const paint = () => {
    const data = [...new Set(ds().map((d) => d.date.slice(0, 7)))]
      .slice(0, +range.value)
      .reverse()
      .map((m) => ds().filter((d) => d.date.startsWith(m)));
    const max = Math.max(...data.map((a) => a.length));
    $("#frequency").innerHTML =
      `<h1>${data.flat().length.toLocaleString()} dreams</h1><small>Entries per recorded month · Select a month for its dreams</small><div class="hist">${data.map((a, i) => `<button data-col="${i}" aria-label="${period(a[0])}, ${a.length} dreams"><i style="height:${(a.length / max) * 72}%"></i><small>${i % Math.ceil(data.length / (small.matches ? 4 : 8)) === 0 ? fmt(a[0], { month: "short", year: "2-digit" }) : ""}</small></button>`).join("")}</div>`;
    const choose = (i) => {
      $("#frequency")
        .querySelectorAll("button")
        .forEach((b, j) => b.setAttribute("aria-pressed", i === j));
      const rows = data[i];
      $("#evidence").innerHTML =
        `<h2>${period(rows[0])} · ${rows.length}</h2><p>Recorded feelings　${esc(
          buckets(rows, "during")
            .slice(0, 3)
            .map(([n, a]) => n + " × " + a.length)
            .join(" · ") || "No labels",
        )}</p>${sources(rows)}`;
    };
    $("#frequency").onclick = (e) => {
      let b = e.target.closest("button");
      if (b) choose(+b.dataset.col);
    };
    choose(data.length - 1);
  };
  range.onchange = paint;
  paint();
}
function reports() {
  const months = [...new Set(ds().map((d) => d.date.slice(0, 7)))];
  windowView(
    "reports",
    "Reports",
    `<div class="split"><section id="issues">${months.map((m, i) => `<button data-issue="${i}">${icon("file-text")}${period({ date: m + "-01" })}</button>`).join("")}</section><article id="issue"></article></div>`,
  );
  function show(i) {
    const m = months[i],
      end = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0))
        .toISOString()
        .slice(0, 10);
    const r = archiveStats.report(ds(), m + "-01", end, buckets);
    $("#issues")
      .querySelectorAll("button")
      .forEach((b, j) => b.setAttribute("aria-current", i === j));
    $("#issue").innerHTML =
      `<small>Monthly report　/　Fictional archive</small><h1>${period({ date: m + "-01" })}</h1><p>${r.sample.length} recorded dreams · ${r.previous.length} in the preceding ${end.slice(-2)} days</p>
 <h3>Most frequent feeling</h3><p>${esc(r.series[0]?.emotion)}</p>${r.rows
   .slice(0, 5)
   .map(
     (row) =>
       `<h3>${esc(row.label)}${["Nightmare", "Lucid"].includes(row.label) ? " · " + row.count : ""}</h3><p>${esc(row.detail)}</p>`,
   )
   .join(
     "",
   )}<details><summary>Source dreams</summary>${sources(ds().filter((d) => d.date.startsWith(m)))}</details>`;
    $("#issue").scrollTop = 0;
  }
  $("#issues").onclick = (e) => {
    let b = e.target.closest("button");
    if (b) show(+b.dataset.issue);
  };
  show(0);
}
function askPage() {
  const examples = [
    "Which people appear together?",
    "When did I first dream about the ocean?",
    "Most common themes",
  ];
  windowView(
    "ask",
    "Ask the archive",
    `<article><form id="question">${icon("search")}<input aria-label="Question" required placeholder="Ask about people, themes or dates"><button>Ask</button></form><div id="examples">${examples.map((t, i) => `<button data-example="${i}">${t}</button>`).join("")}</div><div id="answer" aria-live="polite"></div></article>`,
  );
  const form = $("#question"),
    box = form.querySelector("input");
  $("#examples").onclick = (e) => {
    if (e.target.dataset.example) {
      box.value = examples[e.target.dataset.example];
      form.requestSubmit();
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const r = archiveStats.ask(
      box.value,
      ds(),
      buckets,
      neighbors,
      ds()[0].date,
    );
    $("#answer").innerHTML =
      `<h3>Fictional records · Local archive rules</h3><p>${esc(r.text)}</p>${r.ds.length ? "<h3>Supporting records</h3>" + sources(r.ds) : ""}`;
  };
  box.focus();
}
function settings() {
  windowView(
    "settings",
    "Settings",
    `<section><h3>Appearance</h3>${[
      ["light", "Light appearance", light],
      ["rule", "Eye separator", separator],
      ["wide", "Larger reading text", wide],
      ["grid", "Coordinate plane", showGrid],
    ]
      .map(
        ([key, name, v]) =>
          `<label>${name}<input type="checkbox" role="switch" id="${key}" ${v ? "checked" : ""}></label>`,
      )
      .join("")}
 <h3>Archive</h3>${btn("archives", "book-open", "Switch archive")}<small>Appearance changes apply to this tab only. Backups and personal settings are unavailable in the study.</small></section>`,
  );
  dlg.onchange = () => {
    if (!$("#light")) return;
    light = $("#light").checked;
    separator = $("#rule").checked;
    wide = $("#wide").checked;
    showGrid = $("#grid").checked;
    sync();
    scene.grid(showGrid);
  };
}
function archives() {
  windowView(
    "archives",
    "Switch archive",
    `<section><h3>Fictional workspaces</h3>${[30, 1000].map((n) => btn("size:" + n, n === ds().length ? "check" : "orbit", n.toLocaleString("en") + " dreams")).join("")}<h3>Personal archive</h3>${btn("personal", "shield-check", "My archive")}<small>Demo only. No personal records are connected.</small></section>`,
  );
}
function panelAction(a) {
  if (a === "resume") {
    $("#proof").hidden = true;
    $("#write").hidden = false;
    $("#write textarea").focus();
    return true;
  }
  if (a === "personal") {
    windowView(
      "archives",
      "My archive",
      `<section><p>Personal records stay in the production app. This study cannot open, copy or change them.</p>${btn("archives", "arrow-left", "Return to archives")}</section>`,
    );
    return true;
  }
  const handler = {
    record: () => editor(false),
    edit: () => editor(true),
    menu,
    archives,
    settings,
    ask: askPage,
    connections,
    reports,
    insights,
  }[a];
  if (!handler) return false;
  if (searching) search(false);
  handler();
  return true;
}
mount();
