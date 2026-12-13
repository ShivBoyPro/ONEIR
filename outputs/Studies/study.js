const $ = (s) => document.querySelector(s),
  main = $("main"),
  dlg = $("dialog"),
  opts = new URLSearchParams(location.search);
const names = { A: "Rail", B: "Notebook", C: "Index" };
let mode = names[opts.get("view")] ? opts.get("view") : "A",
  big = opts.get("size") === "1000",
  light = opts.get("theme") === "light",
  journal = false,
  scene,
  selected = 0,
  open = false,
  q = "",
  reverse = false,
  month = "",
  small = matchMedia("(max-width:760px)");
const all = fiction.concat(extended),
  ds = () => (big ? all : fiction);
const icon = (k) =>
  k ? `<svg viewBox="0 0 24 24" aria-hidden=true>${icons[k]}</svg>` : "";
const btn = (a, k, t, only = false, attr = "") =>
  `<button data-action="${a}" aria-label="${t}" title="${t}" ${attr}>${icon(k)}${only ? "" : "<span>" + t + "</span>"}</button>`;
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
const search = () =>
  `<label class="search">${icon("search")}<input type=search aria-label="Search demo" placeholder="Search dreams" autocomplete=off></label>`;
function rows(ids, compact = false) {
  let last = "";
  return (
    ids
      .map((i) => {
        const d = ds()[i],
          m = period(d),
          group = m !== last;
        last = m;
        return (
          (group ? `<h3>${m}</h3>` : "") +
          `<button data-action="pick:${i}" class="entry" aria-current="${i === selected && (journal || open)}"><time>${d.date.slice(-2)}</time><div><b>${d.title}</b>${compact ? "" : "<small>" + d.text.slice(0, 95) + "</small>"}</div></button>`
        );
      })
      .join("") || "<p>No matching dreams</p>"
  );
}
function story(i, context = "map") {
  const d = ds()[i],
    n = context === "continuous" ? [] : neighbors(d);
  return `<article id="dream${i}"><time>${fmt(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</time><h1>${d.title}</h1><p>${d.text}</p>
${context === "map" ? btn("journal", "book-open", "Read in Journal") : btn("map:" + i, "orbit", "Show on map")}
${
  context === "continuous"
    ? ""
    : `<dl>${[
        ["People", d.people],
        ["Places", d.places],
        ["Themes", d.themes],
        ["Feeling", d.during],
      ]
        .filter((x) => x[1])
        .map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>")
        .join(
          "",
        )}</dl>${n.length ? "<h3>Related dreams</h3>" : ""}${n.map((l) => `<button class="relation" data-action="pick:${ds().indexOf(l.x)}"><div>${l.x.title}<small>${l.manual ? "Confirmed connection" : l.shared[0] || "Similar description"}</small></div>${icon("chevron-right")}</button>`).join("")}`
}</article>`;
}
function nav() {
  return `<nav><button class="brand" data-action="options" aria-label="Study options" title="Study options">ONEIR</button>${btn("explore", "orbit", "Explore", false, 'aria-current="' + !journal + '"')}${btn("journal", "book-open", "Journal", false, 'aria-current="' + journal + '"')}${btn("options", "sliders-horizontal", "Study " + mode, true)}</nav>`;
}
function draw() {
  scene?.dispose();
  scene = null;
  document.body.className =
    mode + (journal ? " library" : " space") + (light ? " light" : "");
  main.innerHTML =
    nav() +
    `<button class="demo" data-action="options">Study ${mode}　·　${ds().length.toLocaleString("en")} fictional dreams</button>`;
  if (journal) {
    main.insertAdjacentHTML(
      "beforeend",
      `<div class="workspace"><aside><header><h2>Journal</h2>${btn("sort", "clock-3", reverse ? "Oldest first" : "Newest first")}</header>${search()}<div id="list"></div></aside><section id="paper"></section></div>`,
    );
    refresh();
  } else {
    main.insertAdjacentHTML(
      "beforeend",
      `<canvas id="map"></canvas><canvas id="touch" tabindex=0 aria-label="Dream map. Drag to orbit, brackets to browse."></canvas><aside id="index"><header><h2>Dreams</h2>${btn("sort", "clock-3", "Reverse order", true)}</header>${search()}<div id="list"></div></aside><div class="tools">${btn("back", "arrow-left", "Previous view", true, "id=previous hidden")}${btn("minus", "minus", "Zoom out", true)}${btn("plus", "plus", "Zoom in", true)}${btn("fit", "focus", "Fit map", true)}${btn("time", "calendar-days", "Timeline", true)}</div><section id="reader" hidden></section>`,
    );
    scene = field({
      canvas: $("#map"),
      overlay: $("#touch"),
      records: ds(),
      prefs: {
        opacity: 2.3,
        bottom:
          mode === "C" && small.matches
            ? 85
            : mode === "B" && small.matches
              ? 45
              : 0,
        rail: mode === "A" && !small.matches ? 86 : 0,
      },
      title: (d) => d.title,
      related: neighbors,
      pick: (d) => pick(ds().indexOf(d)),
      review: (d) => pick(ds().indexOf(d)),
    });
    if (open) pick(selected);
    refresh();
  }
  let input = $("input");
  input.value = q;
  input.oninput = () => {
    q = input.value;
    month = "";
    refresh(true);
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter" && matches().length) pick(matches()[0]);
    if (e.key === "ArrowDown") $("#list button")?.focus();
  };
}
function refresh(filter = false) {
  let ids = matches(),
    list = $("#list");
  if (!journal) {
    list.innerHTML = rows(ids, true);
    $("#index").classList.toggle("query", !!q);
    scene.highlight(q ? ids.map((i) => ds()[i]) : []);
    return;
  }
  if (!ids.length) {
    list.innerHTML = "<p>No matching dreams</p>";
    $("#paper").innerHTML = "";
    return;
  }
  if (!ids.includes(selected)) selected = ids[0];
  const months = [...new Set(ids.map((i) => period(ds()[i])))];
  if (!months.includes(month)) month = period(ds()[selected]);
  if (mode === "B") {
    if (small.matches) {
      list.innerHTML = `<select aria-label="Journal month">${months.map((m) => `<option ${m === month ? "selected" : ""}>${m}</option>`).join("")}</select>`;
      list.firstChild.onchange = (e) =>
        act("month:" + ids.find((i) => period(ds()[i]) === e.target.value));
    } else
      list.innerHTML = months
        .map((m, i) =>
          btn(
            "month:" + ids.find((i) => period(ds()[i]) === m),
            "",
            m,
            false,
            'aria-current="' + (month === m) + '"',
          ),
        )
        .join("");
    $("#paper").innerHTML = `<div class="book"><h2>${month}</h2>${ids
      .filter((i) => period(ds()[i]) === month)
      .map((i) => story(i, "continuous"))
      .join("")}</div>`;
  } else {
    list.innerHTML = rows(ids, mode === "C");
    $("#paper").innerHTML =
      `<header>${btn("list", "arrow-left", "Journal")}<span>${ids.indexOf(selected) + 1} of ${ids.length}</span>${btn("prev", "arrow-left", "Previous dream", true)}${btn("next", "chevron-right", "Next dream", true)}</header>${story(selected, "paper")}`;
  }
  $("#paper").scrollTop = 0;
  if (!filter) {
    $("#list [aria-current=true]")?.scrollIntoView({ block: "nearest" });
    if (mode === "B")
      $("#paper").scrollTop = Math.max(
        0,
        ($("#dream" + selected)?.offsetTop || 0) - $("#paper").offsetTop - 125,
      );
  }
  main.classList.toggle("reading", open && mode !== "B");
}
function pick(i) {
  if (i < 0) return;
  selected = i;
  open = true;
  month = period(ds()[i]);
  if (journal) {
    if (!matches().includes(i)) {
      q = "";
      $("input").value = "";
    }
    refresh();
    return;
  }
  q = "";
  $("input").value = "";
  $("input").blur();
  const panel = $("#reader"),
    first = panel.hidden;
  panel.hidden = false;
  panel.innerHTML = `<header>${btn("close", "x", "Close dream", true)}<span>Dream</span>${btn("prev", "arrow-left", "Previous dream", true)}${btn("next", "chevron-right", "Next dream", true)}</header>${story(i)}`;
  panel.scrollTop = 0;
  if (first && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    panel.animate(
      [
        {
          opacity: 0,
          transform: small.matches
            ? "translateY(18px)"
            : mode === "B"
              ? "translateX(16px)"
              : "translateX(-16px)",
        },
        { opacity: 1, transform: "none" },
      ],
      { duration: 240, easing: "cubic-bezier(.2,.85,.3,1)" },
    );
  scene.select(ds()[i]);
  refresh();
  $("#list [aria-current=true]")?.scrollIntoView({ block: "nearest" });
}
function change(next) {
  if (
    document.startViewTransition &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    document.startViewTransition(next);
  else next();
}
function act(a) {
  let [key, val] = a.split(":");
  if (key === "options") {
    dlg.innerHTML = `<header><h2>Design studies</h2>${btn("dismiss", "x", "Close options", true)}</header>${Object.entries(
      names,
    )
      .map(([k, v]) =>
        btn("study:" + k, k === mode ? "check" : "", k + "　" + v),
      )
      .join(
        "",
      )}<hr>${btn("size", "orbit", big ? "Use 30 dreams" : "Use 1,000 dreams")}${btn("theme", "sliders-horizontal", light ? "Dark appearance" : "Light appearance")}<small>Read-only fictional archive</small>`;
    dlg.showModal();
    return;
  }
  if (dlg.open) dlg.close();
  if (key === "dismiss") return;
  if (key === "study" || key === "size" || key === "theme") {
    if (key === "study") mode = val;
    if (key === "size") {
      big = !big;
      selected = 0;
      month = "";
      q = "";
    }
    if (key === "theme") light = !light;
    change(draw);
    return;
  }
  if (["journal", "map", "explore"].includes(key)) {
    if (key === "map") selected = +val;
    open = key === "map" || (key === "journal" && open);
    journal = key === "journal";
    q = "";
    month = "";
    main.classList.remove("reading");
    change(draw);
    return;
  }
  if (key === "list") {
    open = false;
    main.classList.remove("reading");
    return;
  }
  if (key === "sort") {
    reverse = !reverse;
    draw();
    return;
  }
  if (key === "month") {
    month = period(ds()[+val]);
    selected = +val;
    refresh();
    return;
  }
  if (key === "pick") return pick(+val);
  if (key === "next" || key === "prev") {
    let ids = matches();
    return pick(
      ids[
        (ids.indexOf(selected) + (key === "next" ? 1 : -1) + ids.length) %
          ids.length
      ],
    );
  }
  if (key === "close") {
    open = false;
    $("#reader").hidden = true;
    scene.close();
    refresh();
    return;
  }
  if (key === "time") scene.toggle();
  if (key === "fit") scene.fit();
  if (key === "back") scene.back();
  if (key === "plus" || key === "minus")
    scene.zoom(key === "plus" ? 1.35 : 1 / 1.35);
}
document.onclick = (e) => {
  const a = e.target.closest("[data-action]")?.dataset.action;
  if (a) act(a);
};
document.onkeydown = (e) => {
  if (dlg.open) return;
  if (e.key === "Escape") {
    if (q) {
      q = "";
      $("input").value = "";
      refresh();
    } else if (open) act(journal ? "list" : "close");
  }
  if (e.target.tagName === "INPUT") return;
  if (e.key === "/") {
    e.preventDefault();
    $("input").focus();
  }
  if (!journal && e.target !== $("#touch") && ["[", "]"].includes(e.key))
    act(e.key === "]" ? "next" : "prev");
};
small.onchange = draw;
draw();
