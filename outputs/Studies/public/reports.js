import { words, concepts, split } from "./graph.js";
export function shift(day, n) {
  return new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
}
export function period(t, today) {
  let start = today,
    end = today;
  if (t === "Week")
    start = shift(today, -((new Date(today).getUTCDay() + 6) % 7));
  if (t === "Month") start = today.slice(0, 8) + "01";
  if (t === "Year") start = today.slice(0, 4) + "-01-01";
  if (t === "All time") {
    start = "";
    end = "";
  }
  return [start, end];
}
export function report(ds, start, end, buckets) {
  let current = ds.filter(
    (d) => (!start || d.date >= start) && (!end || d.date <= end),
  );
  let prev =
    start && end
      ? shift(start, -1 - (Date.parse(end) - Date.parse(start)) / 86400000)
      : null;
  let previous = prev ? ds.filter((d) => d.date >= prev && d.date < start) : [];
  const rows = [];
  function add(label, records, detail = "") {
    rows.push({
      label,
      detail,
      count: records.length,
      ids: records.map((d) => d.id),
    });
  }
  for (let [k, label] of [
    ["nightmare", "Nightmare"],
    ["lucid", "Lucid"],
  ]) {
    let recorded = current.filter((d) => d[k]);
    add(
      label,
      recorded.filter((d) => d[k] === "Yes"),
      recorded.length +
        " answered · " +
        (current.length - recorded.length) +
        " unknown",
    );
  }
  for (let [k, label] of [
    ["vivid", "Vividness"],
    ["clarity", "Recall clarity"],
    ["sleep", "Sleep hours"],
  ]) {
    let values = current.filter((d) => d[k]);
    add(
      label,
      values,
      mean(values, k) + " · " + (current.length - values.length) + " missing",
    );
  }
  for (let [k, label] of Object.entries({
    during: "Dream emotion",
    after: "Waking emotion",
    people: "Character label",
    pairs: "Co-occurrence",
    places: "Location",
    objects: "Object",
    themes: "Theme",
    inferred: "Suggested theme",
  })) {
    let past = new Map(buckets(previous, k)),
      top = buckets(current, k).slice(0, 6);
    let missing = current.filter((x) => !split(x[k]).length).length;
    if (!top.length && k !== "pairs" && k !== "inferred")
      add(label, [], "No labels recorded");
    for (let [v, records] of top) {
      let before = past.get(v)?.length || 0;
      add(
        label + " · " + v,
        records,
        (k === "pairs" || k === "inferred" ? "" : missing + " untagged. ") +
          (previous.length
            ? "Previous " +
              before +
              " / " +
              previous.length +
              (before === 0 ? " · absent in previous period" : "")
            : ""),
      );
    }
  }
  const links = current.filter((d) => d.links);
  if (links.length)
    add("Confirmed links", links, "Records with outgoing connections");
  for (let d of current.filter((d) => d.context)) {
    let w = words(d.text),
      common = words(d.context).filter((x) => w.includes(x));
    if (common.length)
      add(
        "Waking context overlap",
        [d],
        common.join(", ") + ". Shared wording alone cannot establish a cause.",
      );
  }
  const months = [...new Set(current.map((d) => d.date.slice(0, 7)))].sort();
  let series = months.map((m) => {
    let group = current.filter((d) => d.date.startsWith(m));
    return {
      m,
      ids: group.map((d) => d.id),
      vivid: mean(group, "vivid"),
      recall: mean(group, "clarity"),
      emotion: buckets(group, "during")[0]?.[0] || "—",
    };
  });
  return {
    version: 1,
    title:
      start || end
        ? (start || "Beginning") + " – " + (end || "Present")
        : "All time",
    created: new Date().toISOString(),
    sample: current.map((d) => ({
      id: d.id,
      v: d.v,
      title: d.title || d.text.slice(0, 50),
      date: d.date,
    })),
    previous: previous.map((d) => ({
      id: d.id,
      v: d.v,
      title: d.title || d.text.slice(0, 50),
      date: d.date,
    })),
    prev,
    rows,
    series,
  };
}
function mean(ds, k) {
  let a = ds.filter((d) => d[k]);
  return a.length
    ? (a.reduce((s, d) => s + Number(d[k]), 0) / a.length).toFixed(1) +
        " avg (n=" +
        a.length +
        ")"
    : "No ratings";
}
export function ask(q, ds, buckets, related, today) {
  const query = q
    .toLowerCase()
    .trim()
    .replace("resemble the one i recorded", "similar")
    .replace("over time", "");
  let pool = ds;
  if (/six months|6 months/.test(query))
    pool = pool.filter((d) => d.date >= shift(today, -183) && d.date <= today);
  if (/nightmare/.test(query)) pool = pool.filter((d) => d.nightmare === "Yes");
  if (/lucid/.test(query)) pool = pool.filter((d) => d.lucid === "Yes");
  let term = words(query).filter(
    (t) =>
      !"have dreamed about this person before when did first record location what are most common dream themes which dreams similar last nights night how has recorded emotional content changed over past six months show every involving patterns appear nightmares nightmare characters together frequently the with ever where who many times lucid recurring from emotions feel places people often most can you tell find all time"
        .split(" ")
        .includes(t),
  );
  if (term.length)
    pool = pool.filter((d) => {
      let hay = [
        d.title,
        d.text,
        d.people,
        d.objects,
        d.places,
        d.themes,
        d.during,
      ]
        .join(" ")
        .toLowerCase();
      return term.every((t) => hay.includes(t));
    });
  const none = { text: "No matching records or labels found.", ds: [] };
  if (!pool.length) return none;
  if (/similar/.test(query)) {
    const lastNight = /last night/.test(query);
    let ref = lastNight
      ? pool.find((d) => d.date === shift(today, -1))
      : pool[0];
    if (!ref)
      return {
        text: "No entry dated " + shift(today, -1) + " was found.",
        ds: [],
      };
    let matches = related(ref).map((n) => n.x);
    return {
      text:
        (matches.length ? "Closest recorded matches" : "No close matches") +
        " for “" +
        (ref.title || ref.text.slice(0, 50)) +
        "” based on shared labels, terms or confirmed links.",
      ds: [ref, ...matches],
    };
  }
  if (/first|earliest/.test(query))
    return {
      text: "Earliest matching record · " + pool.at(-1).date,
      ds: [pool.at(-1)],
    };
  if (/emotion.*chang|chang.*emotion/.test(query)) {
    let lines = [...new Set(pool.map((x) => x.date.slice(0, 7)))]
      .sort()
      .map((m) => {
        let a = pool.filter((x) => x.date.startsWith(m));
        return (
          m +
          " · " +
          a.length +
          " records · " +
          (buckets(a, "during")
            .map(([k, v]) => k + " × " + v.length)
            .join(", ") || "no emotion labels")
        );
      });
    return { text: lines.join("\n"), ds: pool };
  }
  let k = /together/.test(query)
    ? "pairs"
    : /emotion/.test(query)
      ? "during"
      : /characters|people/.test(query)
        ? "people"
        : /places|locations/.test(query)
          ? "places"
          : /theme|pattern/.test(query)
            ? "themes"
            : "";
  if (k) {
    let top = buckets(pool, k),
      inferred = false;
    if (!top.length && k === "themes") {
      top = buckets(pool, "inferred");
      inferred = true;
    }
    if (!top.length) return none;
    return {
      text:
        (inferred ? "Suggested themes" : "Recorded labels") +
        " across " +
        pool.length +
        " records\n" +
        top
          .slice(0, 5)
          .map(([t, a]) => t + " · " + a.length)
          .join("\n"),
      ds: pool.filter((d) => top.slice(0, 5).some(([, a]) => a.includes(d))),
    };
  }
  if (!term.length && !/nightmare|lucid|how many|all dreams/.test(query))
    return none;
  return {
    text:
      pool.length +
      " matching record" +
      (pool.length === 1 ? "" : "s") +
      (term.length ? " containing " + term.join(", ") : ""),
    ds: pool,
  };
}
