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
  map: "1",
  journal: "2",
  index: "I",
  search: "/",
  prev: "[",
  next: "]",
  close: "Esc",
  fit: "F",
  time: "T",
};
const control = (a, k, t) => btn(a, k, t, true);
const mark = `<button class="wordmark" data-action="menu" aria-label="Demo and appearance">${icon("mark")}<strong>ONEIR</strong>${icon("down")}</button>`;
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
 <div class="meta"><b>${ds().length.toLocaleString("en")} dreams</b><span>Fictional archive</span></div>
 <div class="zoom plate">${btn("back", "arrow-left", "Previous view", true, "id=previous hidden") + control("plus", "plus", "Zoom in") + control("minus", "minus", "Zoom out") + control("fit", "focus", "Fit map")}</div>
 <aside id="index" class="plate" inert><header><h2>Dream index</h2>${control("sort", "sort", "Reverse order") + control("index", "x", "Close index")}</header><div class="entries"></div></aside>
 <div id="lookup" class="plate">${control("search", "search", "Search dreams")}<input type="search" autocomplete="off" aria-label="Search dreams" placeholder="Search dreams"><kbd>/</kbd><div id="results"></div></div>
 <section id="reader" class="plate" inert aria-label="Selected dream"></section></div>
 <section id="library" inert><aside><header><h2>Journal</h2>${btn("sort", "sort", "Newest first")}</header>${finder}<div class="entries"></div></aside><div id="paper"></div></section>
 ${mark}
 <nav class="plate" aria-label="Archive navigation"><div class="switch"><i></i>${btn("map", "orbit", "Explore") + btn("journal", "journal", "Journal")}</div><div class="extras">${btn("index", "index", "Index") + btn("time", "calendar-days", "Timeline")}</div></nav>
 <div id="tip" role="tooltip"></div>`;
  document.body.className = light ? "light" : "";
  scene = field({
    canvas: $("#map"),
    overlay: $("#touch"),
    records: ds(),
    prefs: { opacity: 1.75, rail: 0, bottom: 0 },
    title: (d) => d.title,
    related: neighbors,
    pick: (d) => pick(ds().indexOf(d)),
    review: (d) => pick(ds().indexOf(d)),
  });
  const nav = $("nav");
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
    if (e.key === "Enter" && matches().length) pick(matches()[0]);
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
    if (small.matches) {
      indexed = false;
      closeReader();
    }
    const ids = matches();
    $("#results").innerHTML = list(ids.slice(0, 32), true);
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
  panel.innerHTML = `<header>${journal ? btn("list", "left", "Journal") : control("close", "x", "Close dream")}<div class="pages">${pager}</div>${journal ? btn("locate", "orbit", "Show on map") : btn("journal", "journal", "Journal")}</header>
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
  if (a === "menu") {
    if (searching) search(false);
    dlg.innerHTML = `<header><h2>Fictional archive</h2>${control("dismiss", "x", "Close")}</header>${[30, 1000].map((n) => btn("size:" + n, n === ds().length ? "check" : "", "" + n.toLocaleString("en") + " dreams")).join("")}<hr>${btn("theme", light ? "moon" : "sky", light ? "Dark appearance" : "Light appearance")}<small>Explore 1　 Journal 2　 Index I　 Search /</small>`;
    dlg.showModal();
    return;
  }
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
  if (a === "fit") scene.fit();
  if (a === "back") scene.back();
  if (a === "time") {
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
  if (dlg.open || e.metaKey || e.altKey || e.ctrlKey) return;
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
  if (e.target.tagName === "INPUT") return;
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
  if (a && (!journal || ["map", "prev", "next"].includes(a))) act(a);
};
mount();
