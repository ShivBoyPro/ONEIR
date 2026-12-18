import {
  navigation,
  dreamCard, journal, explore, favorites, emptyFavorites, finder, prompts,
  release,
  heading,
  collections,
  guide,
  statistics,
  periods,
  saveReport,
} from "@/components/ui/navigation";
import {
  showLayer,
  hideLayer,
  showDialog,
  closeDialog,
  reveal,
  settle,
} from "@/components/ui/motion";
import { field } from "../spatial/scene.js";
if (PUBLIC_DEMO && !/^#demo(100|300|1000)?$/.test(location.hash))
  history.replaceState(null, "", "#demo1000");
import { searchArchive as retrieve } from "./search.js";
const searchArchive = (q, ds) =>
  retrieve(
    q,
    ds,
    demo
      ? async () => {
          throw Error("Offline");
        }
      : undefined,
  );
import { pair, rebuild } from "./graph.js";
import icons from "./icons.js";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  modal = $("dialog");
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (i) =>
  i
    ? `<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" fill="none">${icons[i]}</svg>`
    : "";
const btn = (a, t = "", i = "", c = "", label = t || a) =>
  `<button type="button" class="${c}" data-a="${esc(a)}" aria-label="${esc(label)}" title="${esc(label)}">${icon(i)}${esc(t)}</button>`;
const now = () =>
    new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString(),
  date = () => now().slice(0, 10);
let S,
  page = "Universe",
  timer,
  cleanup = () => {},
  flush = () => {},
  afterSetup,
  saveQueue = Promise.resolve();
const hashAtStart = location.hash,
  demo = /^#demo(100|300|1000)?$/.test(hashAtStart);
window.addEventListener("hashchange", () => {
  if (location.hash !== hashAtStart) location.reload();
});
async function api(key, b = {}) {
  if (PUBLIC_DEMO || demo)
    return (await import("./demo.js")).demoApi(key, b, buckets);
  try {
    let r = await fetch("/" + key, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(b),
      keepalive: key === "draft" && JSON.stringify(b).length < 14000,
    });
    if (!r.ok)
      throw Error(
        r.status === 409
          ? "A newer revision exists. Reload before editing."
          : "Archive unavailable. Check the server and storage.",
      );
    return await r.json();
  } catch (e) {
    if (key !== "state")
      notice(
        e.message === "Failed to fetch"
          ? "Connection lost. Reopen ONEIR to continue."
          : e.message,
      );
    throw e;
  }
}
function notice(t) {
  let el = $("aside");
  (modal.open && !modal.dataset.closing ? modal : document.body).append(el);
  el.textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 5500);
}
function close() {
  document.body.append($("aside"));
  closeDialog(modal, () => {
    modal.close();
    if (modal.querySelector("#guide-root,#finder")) {
      modal.replaceChildren();
      release();
    }
  });
}
modal.oncancel = (e) => {
  e.preventDefault();
  close();
};
function popup(title, html) {
  modal.innerHTML =
    `<div class="row spread"><h2 id="dialog-title">${esc(title)}</h2>${btn("Close", "", "x")}</div>` +
    html;
  release();
  showDialog(modal);
}
const nav = {
  Universe: "Explore",
  Journal: "Journal",
  Favorites: "Favorites",
  Connections: "Connections",
  Insights: "Insights",
  Reports: "Reports",
  Ask: "Ask your dreams",
  Timeline: "Timeline",
  Settings: "Settings",
};
const record = () =>
  btn(
    "Record",
    S.drafts.new ? "Resume draft" : "Record a dream",
    "feather",
    "primary",
  );
function header() {
  document.title=(nav[page]||page)+" · ONEIR";
  document.body.dataset.page = page;
  document.body.dataset.demo = demo;
  if (!$("#destinations"))
    $("header").innerHTML =
      `<button data-a="Switch" class="workspace" aria-label="Switch archive"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4.6"/></svg><b>ONEIR</b><span>${demo ? "Demo archive" : "My archive"}</span>${icon("chevron-right")}</button><div id="quick"></div><div id="destinations"></div><div id="compose"></div>`;
  navigation(page, nav, !!S.drafts.new);
}
// Retain the current list, its filters and the keyboard position for the reader.
let readingOrigin;
function go(p, id) {
  close();
  if (S.setup && ["Settings", "Record"].includes(p)) {
    afterSetup = p;
    popup(
      "Your private archive",
      `<p>Choose a name for this device. Your writing stays on this Mac. No account or cloud connection is needed.</p><form id="setup"><label>Name or alias<input name="name" required maxlength="80" autocomplete="off"></label><button class="primary">Create archive</button></form>`,
    );
    $("#setup").onsubmit = async (e) => {
      e.preventDefault();
      S = await api("setup", { name: e.target.elements.name.value });
      go(afterSetup);
    };
    return;
  }
  flush();
  flush = () => {};
  cleanup();
  cleanup = () => {};
  if (readingOrigin) {
    delete readingOrigin.article.dataset.retained;
    readingOrigin = null;
  }
  if (p==="Universe" && typeof id==="string" && find(id) &&
      ["Journal","Index","Favorites","Ask","Connections"].includes(page)) {
    const article=main.querySelector("article");
    if(article) {
      readingOrigin={page,article,offset:main.scrollTop,windowY:window.scrollY,focus:document.activeElement};
      article.dataset.retained="true";
    }
  }
  page = p;
  header();
  document.documentElement.dataset.theme = (
    S.prefs.appearance || "Dark"
  ).toLowerCase();
  if (document.documentElement.dataset.theme === "system")
    document.documentElement.dataset.theme = matchMedia(
      "(prefers-color-scheme:light)",
    ).matches
      ? "light"
      : "dark";
  document.documentElement.dataset.opaque = String(
    S.prefs.material === "Opaque",
  );
  document.body.className = ["Universe", "Timeline"].includes(p) ? "space" : "";
  settle(main);

  main.innerHTML = "";
  release();
  views[p](id);
  main.scrollTop = 0;
  window.scrollTo(0, 0);
  if (p !== "Record" && !document.body.classList.contains("reading")) {
    const heading = main.querySelector("h1");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
  if (S.warning) notice(S.warning);
  if (!document.body.classList.contains("space")) reveal(main, 0);
}
function home(id) {
  if (id || entityIds) return universe(id === graphView ? undefined : id);
  main.innerHTML = '<div id="explore"></div>';
  const latest=S.dreams.reduce((a,d)=>!a||d.date>a.date?d:a,null);
  explore($("#explore"),S.dreams.length,latest);
  reveal($("#explore"), 0);

}
const labels = {
  during: "Dream emotions",
  after: "Waking emotions",
  people: "People & characters",
  places: "Locations",
  objects: "Objects",
  themes: "Themes",
  sleep: "Hours asleep",
  context: "Waking life",
  notes: "Personal reflections",
  correction: "Analysis corrections",
  links: "Connected dreams",
};
const input = (k, label, value = "", type = "text", extra = "") =>
  `<label>${label}<input type="${type}" name="${k}" value="${esc(value)}" ${extra}></label>`;
const select = (k, label, value, opts) =>
  `<label>${label}<select name="${k}">${opts.map((x) => `<option ${x === value ? "selected" : ""} value="${esc(x)}">${esc(x || "Unknown")}</option>`).join("")}</select></label>`;
const find = (id) => S.dreams.find((x) => x.id === id);
const title = (d) => d.title || d.text.trim().slice(0, 52);
function editor(id) {
  let slot = id || "new",
    draft = S.drafts[slot],
    d = draft?.data || find(id) || { date: date() },
    v = draft?.v ?? find(id)?.v ?? 0;
  main.innerHTML = `<article><h1 class="editor-heading">${id?"Edit dream":draft?"Resume draft":"Record a dream"}</h1><form id="edit"><div class="composer">
 <input class="title" name="title" placeholder="Untitled dream" aria-label="Title" value="${esc(d.title)}">
 <textarea class="story" name="text" aria-label="Dream" required placeholder="What do you remember?">${esc(d.text)}</textarea><div class="row spread">${btn("Universe", "Cancel")}<small id="saved">${draft ? "Draft recovered" : ""}</small><button class="primary">Save dream</button></div></div>
 <div class="row spread"><small>${esc(prettyDate(d.date))}</small><small id="words"></small></div><details><summary>Date, details & reflections</summary> <div class="row">${input("date", "Date", d.date, "date", "required") + input("time", "Approximate time", d.time, "time")}</div>
<p>Separate names, feelings and themes with commas.</p><div class="grid">
 ${Object.entries(labels)
   .slice(0, 6)
   .map(([k, l]) => input(k, l, d[k]))
   .join("")}
 ${select("vivid", "Vividness", d.vivid, ["", "1", "2", "3", "4", "5"]) + select("clarity", "Recall clarity", d.clarity, ["", "1", "2", "3", "4", "5"]) + select("lucid", "Lucid", d.lucid, ["", "Yes", "No"]) + select("nightmare", "Nightmare", d.nightmare, ["", "Yes", "No"]) + input("sleep", labels.sleep, d.sleep, "number", 'min="0" step="any"')}
 </div>${["context", "notes", "correction"].map((k) => `<label>${labels[k]}<textarea name="${k}">${esc(d[k])}</textarea></label>`).join("")}
 <label>Confirmed connections<select multiple name="links">${S.dreams
   .filter((x) => x.id !== id)
   .map(
     (x) =>
       `<option value="${esc(x.id)}" ${d.links?.includes(x.id) ? "selected" : ""}>${esc(title(x))}</option>`,
   )
   .join("")}</select></label></details>
 <div class="row spread">${btn("Discard", "Discard draft")}<small>⌘ / Ctrl + Enter to save</small></div></form></article>`;
  const form = $("#edit"),
    status = $("#saved");
  let dirty = false,
    wait;
  const data = () => {
    let f = new FormData(form);
    return { ...Object.fromEntries(f), links: f.getAll("links").join() };
  };
  flush = () => {
    clearTimeout(wait);
    if (!dirty) return;
    dirty = false;
    let entry = { data: data(), v };
    S.drafts[slot] = entry;
    saveQueue = saveQueue
      .then(() => api("draft", { slot, data: entry }))
      .then(() => {
        if (!dirty) status.textContent = "Draft saved";
      })
      .catch(() => {
        dirty = true;
        status.textContent = "Draft not saved";
      });
  };
  const story = form.elements.text;
  const measure = () => {
    story.style.height = "auto";
    story.style.height = story.scrollHeight + "px";
    const words=story.value.trim().split(/\s+/).filter(Boolean).length;
    $("#words").textContent=words+(words===1?" word":" words");
  };
  form.oninput = () => {
    $("#edit .composer + div small").textContent=prettyDate(form.elements.date.value);
    measure();
    dirty = true;
    status.textContent = "Saving…";
    clearTimeout(wait);
    wait = setTimeout(flush, 280);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!data().text.trim()) return notice("Write a fragment first.");
    flush();
    let b = form.querySelector(".primary");
    b.disabled = true;
    try {
      await saveQueue;
      const prior = new Set(S.dreams.map((d) => d.id));
      S = await api("save", { id, v, data: data() });
      go("Universe", id || S.dreams.find((d) => !prior.has(d.id))?.id);
    } finally {
      b.disabled = false;
    }
  };
  form.querySelector("[data-a=Discard]").onclick = async () => {
    if (confirm("Discard this draft? Saved revisions will stay intact.")) {
      clearTimeout(wait);
      dirty = false;
      await saveQueue;
      S = await api("discard", { slot });
      go("Journal");
    }
  };
  form.elements.text.value = d.text || "";
  measure();
  form.elements.text.focus({ preventScroll: true });
  form.onkeydown = (e) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      go("Universe");
    }
  };
}
window.onpagehide = () => flush();
document.onvisibilitychange = () => {
  if (document.hidden) flush();
};
const readableDate = new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const prettyDate = day => /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day)) ? readableDate.format(new Date(day)) : day;
const reportTitle = r => (r.title||"Dream report").split(" – ").map(prettyDate).join(" – ");
const graphView = Symbol("graph");
const actions = { Close: close, Record: (id) => go("Record", id) };
actions.Map = () => go("Universe",graphView);
actions.MapGuide = () => {actions.Map();actions.Legend()};
actions.Switch = () =>
  popup(
    "Choose archive",
    (PUBLIC_DEMO ? "" : btn("Personal", "My archive")) +
      btn("Demo", "Demo archive · 30") +
      "<p>Fictional archives · Changes stay in this browser.</p>" +
      [100, 300, 1000].map((n) => btn("Preset:" + n, n + " dreams")).join(""),
  );
function switchTo(hash) {
  if (hash === hashAtStart) return close();
  flush();
  saveQueue.then(() => {
    location.hash = hash;
  });
}
actions.Preset = (n) => switchTo("#demo" + n);
actions.Demo = () => switchTo("#demo");
actions.Personal = () => switchTo("");
actions.ResetDemo = async () => {
  if (demo && confirm("Reset demo dreams, edits and reports?")) {
    S = await api("reset");
    go("Universe");
  }
};
document.onclick = (e) => {
  let a = e.target.closest("[data-a]")?.dataset.a;
  if (!a) return;
  dispatch(a);
};
function dispatch(a) {
  let [k, id] = a.split(":");
  if (
    ["Universe", "Timeline"].includes(page) &&
    k === "Timeline" &&
    page !== k &&
    $("#map")
  ) {
    actions.Time();
    return;
  }
  if (k === "Timeline" && page === "Timeline") return;
  if (k === "Read") {
    if (page === "Universe" && $("#map")) {close();actions.Locate(id);}
    else go("Universe", id);
    return;
  }
  if (Object.hasOwn(actions, k)) actions[k](id);
  else if (Object.hasOwn(views, k)) go(k, id);
};
document.onkeydown = (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==="k") {
    e.preventDefault();
    if (S && (!modal.open || modal.dataset.closing)) actions.Quick();
    else if ($("#finder")) close();
    return;
  }
  if (modal.open) return;
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
    $("#edit")?.requestSubmit();
  if (e.target.matches("input,textarea,select")) return;
  if (e.key === "Escape" && page === "Record") return go("Universe");
  if (e.key === "n" && page !== "Record" && !e.ctrlKey && !e.metaKey)
    go("Record");
  if (e.key === "/") {
    e.preventDefault();
    actions.Search();
  }
};
const views = {
  Universe: home,
  Record: editor,
  Timeline: () => {
    universe();
    actions.Time();
  },
};
async function toggleStar(id,button) {
  if(!button || button.disabled || !find(id))return;
  button.disabled=true;
  try {
    // Sequence rapid presses so each update starts from the last saved profile.
    const save=saveQueue.then(async()=>{
      const ids=new Set(S.prefs.favorites||[]);
      if(ids.has(id)) ids.delete(id); else ids.add(id);
      const updated=await api("profile",{...S.prefs,favorites:[...ids]});
      S.prefs=updated.prefs;
      button.setAttribute("aria-pressed",String(ids.has(id)));
      notice(ids.has(id)?"Added to Favorites":"Removed from Favorites");
      if(page==="Favorites") views.Favorites();
    });
    saveQueue=save.catch(()=>{});
    await save;
  } catch { notice("Could not update Favorites"); }
  finally { button.disabled=false; }
}
actions.Star = id=>toggleStar(id,document.querySelector('[data-a="Star:'+CSS.escape(id)+'"]'));
views.Favorites = () => {
  const ids=S.prefs.favorites||[];
  const records=S.dreams.filter(d=>ids.includes(d.id)).map(d=>({id:d.id,title:title(d),date:d.date}));
  shell("Favorites", '<div id="favorites"></div>');
  if(records.length) favorites($("#favorites"),records);
  else emptyFavorites($("#favorites"));
};
views.Index = () => {
  shell(
    "Dream index",
    '<form id="index-filter">' +
      searchBox() +
      '</form><div id="index-list"></div>',
  );
  filter($("#index-filter"), (ds) => ($("#index-list").innerHTML = list(ds)));
};
async function boot() {
  main.innerHTML = '<article><p role="status">Opening archive…</p></article>';
  S = await api("state");
  go("Universe");
}
boot().catch(() => {
  main.innerHTML =
    "<article><h1>Archive unavailable</h1><p>Restart ONEIR and reload. No new archive was created.</p></article>";
});
import { keys, split, concepts, nearest, vector, words } from "./graph.js";
const item = (d) =>
  `<button class="item" data-a="Read:${esc(d.id)}"><small>${esc(prettyDate(d.date))}${d.time?" · "+esc(d.time):""} ${S.drafts[d.id] ? " · Draft" : ""}</small><h3>${esc(title(d))}</h3><p>${esc(d.text.slice(0, 128))}${d.text.length > 128 ? "…" : ""}</p></button>`;
const list = (ds) =>
  ds.length ? ds.map(item).join("") : "<p>No matching records.</p>";
function shell(t, body, action = "") {
  main.innerHTML = `<article><div class="row spread wrap"><h1></h1>${action}</div>${body}</article>`;
  release();
  heading(main.querySelector("h1"), t);
}
function searchBox() {
  return `<input id="q" aria-label="Search dreams" type="search" placeholder="Search dreams…"><details><summary>Filters</summary><div class="grid">${input("from", "From", "", "date") + input("to", "Through", "", "date") + keys.map((k) => input(k, labels[k])).join("")}</div></details>`;
}
function filter(parent, show) {
  let f = () => {
    let values = Object.fromEntries(new FormData(parent)),
      q = parent.querySelector("#q").value.toLowerCase();
    show(
      S.dreams.filter(
        (d) =>
          (!values.from || d.date >= values.from) &&
          (!values.to || d.date <= values.to) &&
          keys.every(
            (k) =>
              !values[k] ||
              (d[k] || "").toLowerCase().includes(values[k].toLowerCase()),
          ) &&
          [
            d.date,
            d.title,
            d.text,
            ...Object.keys(labels).map((k) => d[k]),
            ...concepts(d),
          ]
            .join(" ")
            .toLowerCase()
            .includes(q),
      ),
    );
  };
  parent.oninput = f;
  parent.onsubmit = (e) => e.preventDefault();
  f();
}
function excerpt(text) {
  const line = text.trim();
  if (line.length <= 180) return line;
  const beginning = line.slice(0,180);
  return (beginning.replace(/\s+\S*$/, "") || beginning) + "…";
}
views.Journal = () => {
  if (!S.dreams.length) {
    shell("Journal", '<div id="library"></div>');
    journal($("#library"), [], true);
    return;
  }
  shell(
    "Journal",
    `<form id="filters">${searchBox()}<select name="order" aria-label="Order"><option>Newest first</option><option>Oldest first</option></select></form><div id="library"></div>`,
  );
  filter($("#filters"), (ds) => {
    if ($("#filters").elements.order.selectedIndex) ds.reverse();
    journal($("#library"),ds.map(d=>({id:d.id,title:title(d),date:prettyDate(d.date),text:excerpt(d.text),tone:d.during,favorite:!!S.prefs.favorites?.includes(d.id)})));
  });
};
actions.Quick = () => {
  const records=S.dreams;
  const entry=d=>({id:d.id,title:title(d),date:prettyDate(d.date)});
  popup("Search dreams",'<div id="finder"></div>');
  finder($("#finder"),{
    recent:records.slice(0,4).map(entry),
    commands:[
      [S.drafts.new?"Resume draft":"Record a dream","Record"],
      ["Open dream graph","Map"],["Dream index and filters","Index"],
      ["Recurring themes","Connections:3"],["Graph guide","MapGuide"],
      ...(records.length?[["Latest dream","Read:"+records[0].id]]:[]),
      ...Object.entries(nav).map(([route,name])=>[name,route]),
      ["Switch archive","Switch"]
    ],
    lookup:async q=>{
      const matches=await searchArchive(q,records);
      const term=q.toLowerCase();
      const literal=records.filter(d=>d.date.includes(term)||title(d).toLowerCase().includes(term));
      return [...new Set([...literal,...matches.ds])].slice(0,30).map(entry);
    },
    choose:a=>queueMicrotask(()=>{if(a==="Timeline" && $("#map"))close();dispatch(a)})
  });
  $("#finder input").focus();
};
actions.Search = () => {
  if ($("#query")) return $("#query").focus();
  if (main.querySelector("#q")) return main.querySelector("#q").focus();
  if (matchMedia("(min-width: 1000px)").matches) return actions.Quick();
  popup(
    "Find a dream",
    `<div class="row">${btn("Ask", "Ask the archive", "search")}</div><form id="filters">${searchBox()}</form><div id="results"></div>`,
  );
  filter($("dialog form"), (ds) => ($("dialog #results").innerHTML = list(ds)));
  $("dialog input").focus();
};
function related(d) {
  return nearest(d, S.dreams, S.prefs.decisions)
    .filter(
      (n) => n.manual || ((n.shared.length || n.semantic) && n.score > 0.09),
    )
    .filter((n, i) => n.manual || i < 6);
}
actions.Retry = async (id) => {
  await api("retry", { id });
  go("Universe", id);
};
function analysisView(a) {
  if (!a.model) return "<p>Earlier analysis format. Run again to refresh.</p>";
  return `<small>${demo ? "Fictional example · offline matching · " : ""}${esc(a.model)} · v${a.version} · ${esc(a.date.slice(0, 10))}</small>
 ${a.failed ? "<p>Local model failed. Showing offline matches. Use Analyze again to retry.</p>" : ""}
 <p>${esc(a.limits)}</p>
 ${a.correction ? `<h3>Your correction</h3><p>${esc(a.correction)}</p>` : ""}
 <h3>Suggested classifications</h3>${a.observations.map((o) => `<p>${esc(o.category)} · “${esc(o.excerpt)}”</p>`).join("") || "<p>No supported excerpts found.</p>"}
 <p>Possible themes · ${esc(a.themes.join(", ") || "None matched")}</p>
 ${a.memory.map((m) => (find(m.id) ? btn("Read:" + m.id, "Related · " + title(find(m.id))) : "")).join("")}
 <details><summary>Research references</summary>${a.refs.map((r) => `<p>${esc(r.note)} <a target="_blank" rel="noreferrer" href="${esc(r.url)}">${esc(r.title)} ${r.year || ""}</a></p>`).join("")}</details>`;
}
function download(name, data) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([data], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
actions.Export = async () =>
  download(
    "ONEIR-" + date() + ".json",
    JSON.stringify(await api("export"), null, 2),
  );
actions.Markdown = () =>
  download(
    "Dreams-" + date() + ".md",
    S.dreams
      .map(
        (d) =>
          `# ${title(d)}\n\n${d.date} ${d.time}\n\n${d.text}\n\n` +
          Object.entries(labels)
            .map(([k, l]) => (d[k] ? l + " — " + d[k] : ""))
            .filter(Boolean)
            .join("\n\n"),
      )
      .join("\n\n---\n\n"),
  );
actions.Backup = async () => {
  S = await api("backup");
  go("Settings");
  notice(S.warning || "Local backup verified");
};
actions.Forget = async (k) => {
  const decisions = { ...S.prefs.decisions };
  delete decisions[k];
  S = await api("profile", { ...S.prefs, decisions });
  go("Settings");
};
actions.Layout = async (value) => {
  const p = S.prefs,
    layouts = [...(p.layouts || [])];
  if (value === "new") {
    const xyz = rebuild(S.dreams, p.decisions);
    layouts.push({ xyz, created: new Date().toISOString() });
    value = layouts.length;
  }
  S = await api("profile", { ...p, layouts, layout: Number(value) });
  go("Universe");
};
views.Settings = () => {
  let p = S.prefs;
  shell(
    "Settings",
    `<form id="prefs"><h2>Personal profile</h2>${input("name", "Name", p.name, "text", "required")}
 <h2>Appearance</h2>${select("appearance", "Color scheme", p.appearance || "Dark", ["System", "Light", "Dark"])}
 ${select("material", "Panel transparency", p.material || "System", ["System", "Opaque"])}<h2>Map and navigation</h2><details><summary>Reviewed connections</summary>${
   Object.entries(p.decisions || {})
     .filter(([, v]) => v !== "auto")
     .map(([k, v]) =>
       btn(
         "Forget:" + k,
         (v === "yes" ? "Confirmed" : "Hidden") +
           " · " +
           k
             .split("|")
             .map((id) => (find(id) ? title(find(id)) : "Unknown"))
             .join(" / ") +
           " · Undo",
       ),
     )
     .join("") || "<p>No reviewed connections yet.</p>"
 }</details>${["axes", "plane", "indicator"].map((k, i) => select(k, ["Axes during movement", "Plane during movement", "Compass during movement"][i], p[k] || "On", ["On", "Off"])).join("")}
 ${input("opacity", "Grid opacity (%)", p.opacity ?? 6, "range", 'min="0" max="10"')}
 <details><summary>Spatial layout · v${p.layout || 0}</summary><p>Rebuild moves related groups closer. Restore a previous version at any time.</p>${btn("Layout:new", "Rebuild layout") + btn("Layout:0", "Original") + (p.layouts || []).map((l, i) => btn("Layout:" + (i + 1), "v" + (i + 1) + " · " + l.created.slice(0, 10))).join("")}</details><h2>AI analysis</h2><p>${demo ? "Fictional examples use local matching." : "Offline matching is active by default."}</p>
 <details><summary>Local model and privacy</summary><p>A local Ollama model receives the entry, notes, related IDs, corrections and research notes. Use a downloaded model with cloud disabled.</p>
 ${input("model", "Ollama model", p.model, "text", demo ? "disabled" : 'list="models"')}<datalist id="models"></datalist></details>
 <h2>Storage</h2>${input("keep", "Local backup retention", p.keep, "number", 'min="3" required')}
 <button class="primary">Save settings</button></form>
 <section><h2>Demonstration archive</h2>${btn("Switch", "Switch archive") + (demo ? btn("ResetDemo", "Reset fictional records") : "")}</section><section ${demo ? "hidden" : ""}><h2>Backup and recovery</h2>
 <p>Last verified local copy · ${esc(S.backup || "None")}</p><p>Encrypted destination · ${S.external ? "Configured" : "Not configured"}</p>
 <p>Keep an independent copy on a separate device. See README for encryption, restoration and JSON import. Exports contain private plaintext.</p>
 <div class="row wrap">${btn("Backup", "Back up now", "shield-check", "quiet-action") + btn("Export", "Full JSON", "download") + btn("Markdown", "Markdown", "download")}</div>
 <p>Anyone with access to this computer may be able to open the running archive. Quit the server when finished.</p></section>`,
    "",
  );
  if (!demo)
    api("models").then((x) => {
      const model = $("#prefs input[name=model]");
      if (!model || !x.models?.length) return;
      model.parentElement.insertAdjacentHTML(
        "beforebegin",
        select("detected", "Available on this Mac", p.model || "", [
          "Offline",
          ...x.models,
          "Other",
        ]),
      );
      const pick = $("[name=detected]");
      pick.value = p.model
        ? x.models.includes(p.model)
          ? p.model
          : "Other"
        : "Offline";
      pick.onchange = () => {
        model.parentElement.hidden = pick.value !== "Other";
        if (pick.value !== "Other")
          model.value = pick.value === "Offline" ? "" : pick.value;
      };
      pick.onchange();
    });
  $("#prefs").onsubmit = async (e) => {
    e.preventDefault();
    let b = { ...p, ...Object.fromEntries(new FormData(e.target)) };
    b.keep = Number(b.keep);
    if (/cloud|:remote/i.test(b.model))
      return notice("Choose an offline model.");
    S = await api("profile", b);
    go("Settings");
    notice(S.warning || "Settings saved");
  };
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
let entityIds;
actions.Category = (i) => views.Connections(Number(i));
views.Connections = (index = 0) => {
  index = Number(index);
  shell(
    "Connections",
    `<div class="tabs">${keys.map((k, i) => btn("Category:" + i, ["People", "Places", "Objects", "Themes", "Emotions", "Waking"][i])).join("")}</div><div id="folders"></div><div id="entities"></div>`,
  );
  const groups = buckets(S.dreams, keys[index]);
  collections(
    $("#folders"),
    groups
      .slice(0, 3)
      .map(([name, ds]) => [
        name,
        ds.map((d) => ({ id: d.id, title: title(d), date: d.date })),
      ]),
    (id) => go("Universe", id),
    (i) => popup(groups[i][0], list(groups[i][1])),
  );
  let html = [keys[index]]
    .map((k) => {
      let rows = buckets(S.dreams, k);
      return rows.length
        ? `<section><h2>${labels[k]} · ${rows.length}</h2><p>${rows.filter((r) => r[1].length > 1).length} recurring labels${k === "people" ? " · Shared names may refer to different people." : ""}</p>${rows
            .map(
              ([name, ds], i) =>
                `<details class="entity"><summary>${esc(name)} <b>${ds.length}</b><i style="width:${(ds.length / rows[0][1].length) * 100}%"></i></summary><small>First ${ds.at(-1).date} · Latest ${ds[0].date}</small><p>Also recorded · ${esc(
                  keys
                    .filter((x) => x !== k)
                    .flatMap((x) =>
                      buckets(ds, x)
                        .slice(0, 2)
                        .map(([v]) => v),
                    )
                    .join(", ") || "—",
                )}</p>${btn("Group:" + i, "See on map", "network")}<details><summary>Confirm, rename or merge</summary><p>Choose mentions and assign an existing label to merge.</p><form class="rename" data-key="${k}" data-name="${esc(name)}">${ds.map((d) => `<label class="row"><input type="checkbox" name="id" value="${esc(d.id)}">${esc(title(d))} · ${esc(d.date)}</label>`).join("")}${input("name", "Confirmed label", name)}<div class="row wrap"><button class="quiet-action">Apply to selected</button><button value="remove">Remove tag</button></div></form></details>${list(ds)}</details>`,
            )
            .join("")}</section>`
        : "";
    })
    .join("");
  $("#entities").innerHTML =
    html ||
    "<p>Add people, places, objects, themes or emotions to a dream to start exploring.</p>";
  $(".tabs button:nth-child(" + (index + 1) + ")").classList.add("current");
  actions.Group = (i) => {
    entityIds = new Set(buckets(S.dreams, keys[index])[i][1].map((d) => d.id));
    go("Universe");
  };
  for (let form of document.querySelectorAll(".rename"))
    form.onsubmit = async (e) => {
      e.preventDefault();
      let f = new FormData(form),
        ids = f.getAll("id"),
        k = form.dataset.key,
        old = form.dataset.name,
        name = e.submitter.value === "remove" ? "" : f.get("name").trim();
      if (!ids.length) return notice("Select records first.");
      if (
        !confirm(
          "Update labels in " +
            ids.length +
            " records? Earlier revisions will remain available.",
        )
      )
        return;
      S = await api("tag", { ids, k, old, name });
      go("Connections");
    };
};
import { period, report, ask } from "./reports.js";
let currentReport;
const caveat =
  "Only recorded dreams are counted. Missing labels are unknown. Small samples and changes in recall can distort comparisons.";
function chart(series) {
  let top = Math.max(1, ...series.map((s) => s.ids.length));
  return (
    '<div class="bars">' +
    series
      .map(
        (s, i) =>
          '<button data-a="Month:' +
          i +
          '" title="' +
          esc(s.m) +
          '"><b>' +
          s.ids.length +
          '</b><i style="height:' +
          Math.round((108 * s.ids.length) / top) +
          'px"></i>' +
          esc(s.m) +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}
actions.Month = (i) => {
  const s = currentReport.series[i],
    ids = new Set(s.ids);
  popup(
    s.m,
    currentReport.sample
      .filter((d) => ids.has(d.id))
      .map((d) =>
        btn(
          "Revision:" + d.id + "@" + d.v,
          d.date + " · " + d.title,
          "",
          "relation",
        ),
      )
      .join(""),
  );
};
views.Revision = async (key) => {
  const [id, v] = key.split("@");
  shell("Dream revision", '<p role="status">Opening revision…</p>', "");
  const container = main.firstChild;
  const { versions } = await api("history", { id });
  if (!container.isConnected) return;
  const revision = versions.find((r) => String(r.v) === v);
  if (!revision) {
    container.innerHTML = "<p>This revision could not be opened.</p>";
    return;
  }
  const d = JSON.parse(revision.data);
  shell(
    title(d),
    `<small>${esc(d.date)} · Revision ${esc(v)}</small><div class="prose">${esc(d.text)}</div>${Object.entries(
      labels,
    )
      .filter(([k]) => d[k] && k !== "links")
      .map(([k, l]) => `<p>${l} · ${esc(d[k])}</p>`)
      .join("")}`,
    btn("Read:" + id, "Latest revision", "chevron-right", "quiet-action"),
  );
};
function calendar(r) {
  if (r.sample.length < 4) return "";
  const days = new Map();
  for (const d of r.sample) {
    if (!days.has(d.date)) days.set(d.date, []);
    days.get(d.date).push(d);
  }
  return `<h3>Recording history</h3><div class="calendar">${r.series
    .slice(-12)
    .map(({ m }) => {
      const first = new Date(m + "-01T12:00"),
        n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
      return `<div><small>${first.toLocaleDateString("en", { month: "short", year: "2-digit" })}</small><div class="days">${Array.from(
        { length: n },
        (_, i) => {
          const day = m + "-" + String(i + 1).padStart(2, "0"),
            records = days.get(day);
          return records
            ? btn(
                "Day:" + day,
                String(i + 1),
                "",
                "marked",
                day + " · " + records.length + " recorded",
              )
            : `<span>${i + 1}</span>`;
        },
      ).join("")}</div></div>`;
    })
    .join("")}</div>`;
}
actions.Day = (day) =>
  popup(
    day,
    currentReport.sample
      .filter((d) => d.date === day)
      .map((d) => btn("Revision:" + d.id + "@" + d.v, d.title))
      .join(""),
  );
function publication(r) {
  let n = r.sample.length;
  const saved = new Map([...r.previous, ...r.sample].map((d) => [d.id, d]));
  const refs = (ids) =>
    ids
      .map((id) => {
        const d = saved.get(id);
        return d
          ? btn("Revision:" + id + "@" + d.v, d.date + " · " + d.title)
          : "";
      })
      .join("");
  return `<div class="publication"><small>${esc(prettyDate(r.created.slice(0, 10)))} · ${demo ? "Fictional demo" : "Personal report"}</small><h2>${esc(reportTitle(r))}</h2>
 <p>${n} recorded · ${esc(caveat)}</p>
 ${r.prev ? `<details><summary>Previous equal-length period from ${esc(r.prev)} · ${r.previous.length} records</summary>${refs(r.previous.map((d) => d.id))}</details>` : ""}
 ${r.series.length > 1 ? `<h3>Dreams recorded by month</h3>${chart(r.series)}` : ""}
 <details class="report-group"><summary>Monthly details · ${r.series.length} months</summary>${r.series.map((s) => `<details><summary>${esc(s.m)} · ${s.ids.length} recorded · Leading emotion ${esc(s.emotion)}</summary><p>Vividness ${esc(s.vivid)} · Recall ${esc(s.recall)}</p>${refs(s.ids)}</details>`).join("")}
 </details>${r.sample.length>=4 ? `<details class="report-group"><summary>Recording history</summary>${calendar(r)}</details>` : ""}<details class="report-group"><summary>Content & recall</summary><p>Bars show the share of all ${n} records. Up to six leading labels per category. Suggested themes use keyword matching.</p>
 ${r.rows
   .filter((row) => row.count > 0)
   .map(
     (row) =>
       `<details><summary><span>${esc(row.label)}</span> <strong>${row.count}</strong><small>${esc(row.detail)}</small><meter min="0" max="${n || 1}" value="${row.count}"></meter></summary>${refs(row.ids)}</details>`,
   )
   .join("")}
 </details><h3>Research & limitations</h3><p>Structured diaries support comparisons between reports. This custom journal has no clinical scoring. <a href="https://pubmed.ncbi.nlm.nih.gov/33178086/" rel="noreferrer" target="_blank">The Dreamland (2020)</a></p></div>`;
}
views.Insights = () => {
  shell(
    "Insights",
    `<form id="range"><div id="periods"></div><details><summary>Custom range</summary><div class="grid">${input("start", "From", "", "date") + input("end", "Through", "", "date")}</div></details></form><div id="statistics"></div><div id="issue"></div>`,
    btn("Reports", "Saved reports", "file-text"),
  );
  let f = $("#range");
  function render() {
    let { start, end } = Object.fromEntries(new FormData(f));
    currentReport = report(S.dreams, start, end, buckets);
    $("#issue").innerHTML = currentReport.sample.length
      ? `<div class="row wrap"><div id="save-report"></div>${btn("Download", "Export", "download")}</div>` +
        publication(currentReport)
      : "<p>No records in this period.</p>";
    release();
    if ($("#save-report")) saveReport($("#save-report"));
    const host = $("#statistics");
    if (currentReport.sample.length) statistics(host, currentReport);
    else {
      host.replaceWith(host.cloneNode(false));
      release();
    }
    reveal($("#issue"));
  }
  actions.Range = (t) => {
    periods($("#periods"), t, actions.Range);
    let [a, b] = period(t, date());
    f.elements.start.value = a;
    f.elements.end.value = b;
    render();
  };
  f.oninput = () => {
    periods($("#periods"), "", actions.Range);
    render();
  };
  actions.Range("All time");
};
actions.SaveIssue = async () => {
  S = await api("report", currentReport);
  go("Reports");
};
actions.Download = () =>
  download(
    "Report-" + date() + ".md",
    `# ${currentReport.title}\n\n${caveat}\n\n${currentReport.rows.map((x) => "- " + x.label + " — " + x.count + " " + x.detail + " " + x.ids.join(", ")).join("\n")}\n\n## Complete report and source index\n\n    ${JSON.stringify(currentReport)}`,
  );
views.Reports = () =>
  shell(
    "Reports",
    S.reports.length
      ? S.reports
          .map(
            (r, i) =>
              `<button class="item" data-a="Issue:${i}"><small>${esc(prettyDate(r.created.slice(0, 10)))} · ${demo ? "Demo · " : ""}${r.sample.length} records</small><h2>${esc(reportTitle(r))}</h2><p>${r.series.length} month${r.series.length===1?"":"s"} represented · ${r.previous.length} records in comparison period</p></button>`,
          )
          .join("")
      : "<p>Choose a period in Insights to save your first report.</p>",
    btn("Insights", "New report", "plus", "primary"),
  );
views.Issue = (i) => {
  currentReport = S.reports[i];
  shell(
    "Report",
    publication(currentReport),
    btn("Download", "Export", "download", "quiet-action"),
  );
};
views.Ask = () => {
  shell(
    "Ask your dreams",
    `<form id="ask" class="row"><input aria-label="Question" placeholder="When did I first dream about the ocean?" required><button class="primary">Ask</button></form><div id="answer" aria-live="polite"></div><div id="suggestions"></div>`,
    "",
  );
  prompts($("#suggestions"),["When did I first dream about the ocean?", "Which people appear together most frequently?", "Show me dreams involving unfamiliar buildings", "Which dreams resemble the one I recorded last night?", "How has the recorded emotional content changed over time?"]);
  let form = $("#ask");
  actions.Example = (i) => {
    if($("#answer").hasAttribute("aria-busy"))return;
    form.firstChild.value = $('[data-a="Example:' + i + '"]').textContent;
    form.requestSubmit();
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const q = form.firstChild.value,
      answer = $("#answer");
    if(answer.hasAttribute("aria-busy")||!q.trim())return;
    answer.setAttribute("aria-busy", "true");
    form.querySelector("button").disabled=true;
    try {
    let r =
      /appear together|most common themes|emotional content changed|resemble the one|similar to last night/i.test(
        q,
      )
        ? ask(q, S.dreams, buckets, related, date())
        : await searchArchive(q, S.dreams);
    answer.insertAdjacentHTML(
      "afterbegin",
      `<section><small>${esc(r.mode || "Archive statistics")}</small><h3>${esc(q)}</h3><p style="white-space:pre-line">${esc(r.text)}</p>${r.ds
        .slice(0, 60)
        .map(
          (d) =>
            `<button class="item" data-a="Read:${d.id}"><small>${esc(d.date)}</small><h2>${esc(title(d))}</h2>${esc(r.excerpt?.(d) || d.text.slice(0, 160))}</button>`,
        )
        .join("")}</section>`,
    );
    reveal(answer.firstElementChild);
    if(form.firstChild.value===q) form.reset();
    } catch { notice("Unable to search the archive. Try again."); }
    finally {answer.removeAttribute("aria-busy");form.querySelector("button").disabled=false}
  };
};

function universe(id) {
  const count = S.dreams.length;
  main.innerHTML = `<canvas id="map"></canvas><canvas id="touch" tabindex="0" aria-label="Dream map. Brackets select dreams, arrows pan, plus and minus zoom."></canvas>
 <div id="dock"><div class="searchline">${btn("Index", "", "search", "", "Dream index")}<input type="search" id="query" placeholder="Search dreams" aria-label="Search dreams" autocomplete="off">${btn("Filter", "Filters")}</div>
 <nav hidden>${Object.entries(nav)
   .map(([k, t]) => btn(k, t))
   .join("")}</nav><div id="matches" hidden></div></div>
 ${count ? "" : `<div id="first"><h1>Your first dream.</h1>${record()}</div>`}
 <div id="reader" hidden></div>
 ${count ? `<div class="scale"><button id="previous" hidden data-a="Previous" aria-label="Previous camera view">${icon("arrow-left")}</button>${btn("In", "", "plus", "", "Zoom in") + btn("Out", "", "minus", "", "Zoom out") + btn("Fit", "", "focus", "", "Reset globe")}</div><footer><span>${count} dream${count === 1 ? "" : "s"}</span>${btn("Legend", "Guide")}</footer>` : ""}`;
  const dock = $("#dock"),
    query = $("#query"),
    results = $("#matches"),
    menu = $("#dock nav"),
    reader = $("#reader"),
    touch = $("#touch");
  let source,
    origin,
    subset = S.dreams;
  S.dreams.forEach((d) => {
    d.originalPosition ??= d.xyz;
    d.xyz =
      S.prefs.layouts?.[S.prefs.layout - 1]?.xyz[d.id] || d.originalPosition;
    d.vector = vector(d);
  });
  const scene = field({
    canvas: $("#map"),
    overlay: touch,
    prefs: S.prefs,
    records: S.dreams,
    title,
    related,
    pick: (d) => select(d, true),
    review: (x) => actions.Evidence(x.id, true),
  });
  if (entityIds) {
    subset = S.dreams.filter((d) => entityIds.has(d.id));
    scene.filter(subset);
    $("#dock [data-a=Filter]").textContent = subset.length + " matches";
    entityIds = null;
  }
  let retract;
  function expand() {
    clearTimeout(retract);
    dock.classList.remove("recessed");
  }
  function recede() {
    clearTimeout(retract);
    if (count)
      retract = setTimeout(() => {
        if (
          !dock.matches(":focus-within,:hover") &&
          menu.hidden &&
          results.hidden
        )
          dock.classList.add("recessed");
      }, 2600);
  }
  dock.onpointerenter = expand;
  dock.onfocusin = expand;
  dock.onfocusout = recede;
  dock.onpointerleave = recede;
  recede();
  function collapse() {
    serial++;
    clearTimeout(pending);
    clearTimeout(preview);
    scene.cancelPreview();
    scene.highlight([]);
    recede();
    hideLayer(menu);
    hideLayer(results);
    dock.classList.remove("expanded");
  }
  function select(d, newSource) {
    if (!d) return;
    if (!subset.includes(d)) {
      subset = S.dreams;
      scene.filter(subset);
      $("#dock [data-a=Filter]").textContent = "Filters";
    }
    collapse();
    query.blur();
    if (newSource || !source) {
      origin = d;
      source = related(d);
    }
    reader.classList.remove("expanded");
    reader.innerHTML = `<div id="dream-card"></div>${btn("Exit","","x","card-close","Close dream")}<div id="dream-details" hidden><div class="row detail-top">${btn("Fold","","arrow-left","","Back to card")}<small>${esc(d.date)} ${esc(d.time||"")}</small></div><h1>${esc(title(d))}</h1><div class="prose">${esc(d.text)}</div>
 <div class="row wrap detail-actions"><button id="favorite" aria-pressed="${!!S.prefs.favorites?.includes(d.id)}">Favorite</button>${btn("Record:" + d.id, "Edit", "pencil") + btn("More", "Analysis & details")}</div><div id="extra" hidden></div>
 ${
   source.length
     ? `<details><summary>Related dreams</summary>${[
         origin,
         ...source.map((n) => n.x),
       ]
         .filter((x) => x !== d)
         .map(
           (x) =>
             btn("Nearby:" + x.id, title(x), "chevron-right", "link") +
             ('<small class="reason">' +
               esc(
                 x === origin
                   ? "Starting dream"
                   : source.find((n) => n.x === x)?.manual
                     ? "Confirmed connection"
                     : source
                         .find((n) => n.x === x)
                         ?.shared.slice(0, 3)
                         .join(" · ") || "Semantic similarity",
               ) +
               "</small>") +
             (x === origin ? "" : btn("Evidence:" + x.id, "Review connection")),
         )
         .join(
           "",
         )}${origin !== d ? btn("Explore", "Explore from here") : ""}</details>`
     : ""
 }</div>`;
    release();
    const details = $("#dream-details"), card = $("#dream-card");
    const star = $("#favorite");
    star.onclick = () => toggleStar(d.id,star);
    const expandDream = () => {
      reader.classList.add("expanded");
      card.hidden = true;
      details.hidden = false;
      reader.scrollTop = 0;
      reveal(details);
      details.querySelector("button").focus({preventScroll:true});
    };
    actions.Fold = () => {
      reader.classList.remove("expanded");
      details.hidden = true;
      card.hidden = false;
      reader.scrollTop = 0;
      reveal(card);
      card.querySelector(".rmc-card").focus({preventScroll:true});
    };
    const themes = split(d.themes);
    const recurring = themes.filter(t=>S.dreams.some(other=>other.id!==d.id && split(other.themes).includes(t)));
    dreamCard(card, {id:d.id,title:title(d),date:d.date,text:d.text,
      tone:split(d.during)[0] || split(d.after)[0] || "—",
      category:concepts(d)[0] || themes[0] || "—",recurring},expandDream);
    actions.Evidence = (id, fromEdge = false) => {
      const start = fromEdge ? d : origin;
      const n = (fromEdge ? related(d) : source).find((l) => l.x.id === id);
      if (!n) return;
      popup(
        "Connection evidence",
        `<p>${esc(Object.keys(n.breakdown).join(" · "))}</p>${[start, n.x].map((x) => `<h3>${esc(title(x))}</h3><div class="prose">${esc(x.text)}</div>`).join("")}<p>Matching labels can refer to different people. Description similarity measures wording and meaning, without psychological interpretation.</p>${btn("Decision:yes", "Confirm connection") + btn("Decision:no", "Hide connection") + btn("Decision:auto", "Use automatic matching")}`,
      );
      actions.Decision = async (value) => {
        const decisions = { ...S.prefs.decisions, [pair(start, n.x)]: value };
        S = await api("profile", { ...S.prefs, decisions });
        close();
        go("Universe", start.id);
      };
    };
    if (!reader.hidden) reveal(card);
    reader.scrollTop = 0;
    showLayer(reader);
    reader.setAttribute("aria-label", "Dream reader");
    reader.setAttribute("role", "region");
    document.body.classList.add("reading");
    scene.select(d);
    actions.Explore = () => select(d, true);
    actions.More = async () => {
      const extra = $("#extra");
      if (!extra.hidden) return hideLayer(extra);
      extra.textContent = "Reading archive…";
      showLayer(extra);
      const { jobs, versions } = await api("history", { id: d.id });
      extra.innerHTML = `<section><h2>Recorded details</h2>${Object.entries({
        ...labels,
        vivid: "Vividness",
        clarity: "Recall",
        nightmare: "Nightmare",
        lucid: "Lucid",
      })
        .filter(([k]) => d[k] && k !== "links")
        .map(([k, l]) => `<p>${l} · ${esc(d[k])}</p>`)
        .join(
          "",
        )}<h2>Analysis</h2>${jobs.map((j, i) => `<details ${i ? "" : "open"}><summary>Revision ${j.v} · ${esc(j.status)}</summary>${j.result ? analysisView(JSON.parse(j.result)) : ""}</details>`).join("")}${demo ? "" : btn("Retry:" + d.id, "Analyze again")}<details><summary>History</summary>${versions.map((v) => btn("Revision:" + d.id + "@" + v.v, "Revision " + v.v)).join("")}</details></section>`;
    };
  }
  actions.Exit = () => {
    if(readingOrigin) {
      const prior=readingOrigin;
      readingOrigin=null;
      delete prior.article.dataset.retained;
      cleanup();
      cleanup=()=>{};
      page=prior.page;
      document.body.className="";
      header();
      main.replaceChildren(prior.article);
      release();
      if(page==="Favorites") views.Favorites();
      main.querySelectorAll(".star-entry").forEach(button=>{
        button.setAttribute("aria-pressed",String(!!S.prefs.favorites?.includes(button.dataset.a.slice(5))));
      });
      main.scrollTop=prior.offset;
      window.scrollTo(0,prior.windowY);
      (prior.focus?.isConnected && prior.focus!==document.body ? prior.focus : main).focus({preventScroll:true});
      reveal(main,0);
      return;
    }
    hideLayer(reader);
    document.body.classList.remove("reading");
    scene.close();
    source = null;
    (touch.hidden ? $("#map") : touch).focus();
  };
  actions.Nearby = (id) => select(find(id), false);
  actions.Menu = () => {
    expand();
    hideLayer(results);
    if (menu.hidden || menu.inert) showLayer(menu);
    else hideLayer(menu);
  };
  actions.Time = () => {
    page = scene.toggle() ? "Timeline" : "Universe";
    header();
    reveal($("#touch").hidden ? $("#map") : $("#touch"));
  };
  actions.Previous = () => scene.back();
  actions.Legend = () => {
    if (page === "Timeline")
      return popup(
        "Timeline",
        "<p>Dreams are arranged by date. Select an entry to read it or return to Explore for the sphere.</p>",
      );
    modal.innerHTML = '<div id="guide-root"></div>';
    release();
    guide($("#guide-root"));
    showDialog(modal);
  };
  actions.In = () => scene.zoom(1.35);
  actions.Out = () => scene.zoom(0.74);
  actions.Fit = () => {
    if (!reader.hidden && !reader.inert) actions.Exit();
    if(reader.isConnected) scene.fit();
  };
  actions.Filter = () => {
    popup(
      "Filter dreams",
      `<form>${searchBox()}</form>${btn("Close", "Apply", "", "primary")}`,
    );
    $("dialog details").open = true;
    filter($("dialog form"), (ds) => {
      subset = ds;
      scene.filter(ds);
      $("#dock [data-a=Filter]").textContent =
        ds.length === count ? "Filters" : ds.length + " / " + count;
      $("dialog .primary").textContent = "Show " + ds.length + " dreams";
    });
  };
  let pending,
    serial = 0;
  function search() {
    hideLayer(menu);
    let q = query.value.trim(),
      n = ++serial;
    clearTimeout(pending);
    function show(ds, mode = "", excerpt) {
      scene.highlight(q ? ds : []);
      results.innerHTML =
        (mode ? "<small>" + esc(mode) + "</small>" : "") +
        (ds
          .slice(0, 20)
          .map(
            (d) =>
              `<button data-a="Locate:${d.id}"><span>${esc(title(d))}<small>${esc(excerpt?.(d).slice(0, 110) || d.date)}</small></span></button>`,
          )
          .join("") || "<p>No matching dreams.</p>");
      showLayer(results);
      reveal(results.firstElementChild);
    }
    show(
      subset.filter((d) => title(d).toLowerCase().includes(q.toLowerCase())),
    );
    if (q)
      pending = setTimeout(async () => {
        let r = await searchArchive(q, subset);
        if (n === serial && query.value.trim() === q && query.isConnected)
          show(r.ds, r.mode, r.excerpt);
      }, 220);
  }
  actions.Locate = (id) => {
    query.value = "";
    select(find(id), true);
    (touch.hidden ? $("#map") : touch).focus();
  };
  query.onfocus = search;
  query.oninput = search;
  let preview;
  results.onfocusin = (e) => {
    clearTimeout(preview);
    const d = find(e.target.dataset.a?.split(":")[1]);
    if (d)
      preview = setTimeout(() => {
        if (document.activeElement === e.target) scene.preview(d);
      }, 180);
  };
  touch.addEventListener("wheel", () => clearTimeout(preview));

  dock.onkeydown = (e) => {
    let a = [...results.querySelectorAll("button")],
      i = a.indexOf(document.activeElement);
    if (e.key === "Enter" && e.target === query) a[0]?.click();
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      a[(i + (e.key === "ArrowDown" ? 1 : -1) + a.length) % a.length]?.focus();
    }
  };
  touch.addEventListener("pointerdown", collapse);
  $("#map").addEventListener("pointerdown", collapse);
  const keysMap = (e) => {
    if (modal.open || e.defaultPrevented) return;
    if (e.key === "Escape") {
      if (!menu.hidden || !results.hidden) {
        collapse();
        query.blur();
      } else actions.Exit();
    }
  };
  window.addEventListener("keydown", keysMap);
  cleanup = () => {
    clearTimeout(retract);
    clearTimeout(pending);
    clearTimeout(preview);
    scene.dispose();
    window.removeEventListener("keydown", keysMap);
  };
  if (id) select(find(id), true);
}
