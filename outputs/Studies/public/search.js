import { keys, concepts, nearest, split } from "./graph.js";
const tokens = (s) => s.toLowerCase().match(/[\p{L}\d]+/gu) || [];
const stop = new Set(
  tokens(
    "what are show find dreams dream involving about i ever say said recorded my in a did where me the how many often do have were first earliest last which that with of and to someone when felt record is was an had there appeared appear who seen before",
  ),
);
const remote = async (body) => {
  let r = await fetch("/retrieve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return r.json();
};
export async function searchArchive(
  input,
  all,
  run = remote,
  method = "hybrid",
) {
  let q = input.toLowerCase().replaceAll("’", "'").trim();
  const month =
    "january february march april may june july august september october november december"
      .split(" ")
      .findIndex((m) => tokens(q).includes(m)) + 1;
  const year = q.match(/\b(?:19|20)\d\d\b/)?.[0],
    day = q.match(/\d{4}-\d\d-\d\d/)?.[0],
    exclude = q.match(/without (?:mentioning )?(?:the |my )?(.+)/)?.[1];
  let exact = q.match(/["“]([^"”]+)["”]/)?.[1],
    hi = /\b(?:say|said|saying) hi\b/.test(q);
  let pool = all.filter(
    (d) =>
      (!year || d.date.startsWith(year)) &&
      (!day || d.date === day) &&
      (!month || +d.date.slice(5, 7) === month) &&
      (!/nightmares?/.test(q) || d.nightmare === "Yes") &&
      (!/lucid/.test(q) || d.lucid === "Yes") &&
      (!exclude ||
        !tokens(exclude).some((t) =>
          tokens(
            [d.text, d.title, ...keys.map((k) => d[k])].join(" "),
          ).includes(t),
        )),
  );
  let terms = tokens(
    exact || q.split("without")[0].replace(day || year || "", ""),
  ).filter(
    (t) => !stop.has(t) && !/^nightmares?$|^lucid$/.test(t) && !monthName(t),
  );
  function monthName(t) {
    return (
      month &&
      new Date(2000, month - 1, 1)
        .toLocaleString("en", { month: "long" })
        .toLowerCase() === t
    );
  }
  function result(ds, mode, summary) {
    if (/first|earliest/.test(q))
      ds = ds
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 1);
    return {
      ds,
      mode,
      text:
        summary ||
        (ds.length
          ? ds.length +
            " matching record" +
            (ds.length === 1 ? "" : "s") +
            (/first|earliest/.test(q) ? " · earliest " + ds[0].date : "")
          : "No supporting records found."),
      excerpt: (d) =>
        d.text
          .split(/(?<=[.!?])\s+/)
          .find((s) =>
            hi
              ? /\b(hi|hello|greet\w*)\b/i.test(s)
              : terms.some((t) => tokens(s).includes(t)),
          ) || d.text.slice(0, 180),
    };
  }
  if (hi) {
    let groups = [[], [], []];
    for (let d of pool) {
      let s = d.text
        .toLowerCase()
        .replace(/[“”",:’']/g, "")
        .replace(/\s+/g, " ");
      if (
        /\bi (?:said|say|shouted|whispered|called) hi\b|\bhi i (said|called|whispered)\b/.test(
          s,
        )
      )
        groups[0].push(d);
      else if (/\bhi\b/.test(s)) groups[1].push(d);
      else if (/\b(hello|hey|greeted|greeting)\b/.test(s)) groups[2].push(d);
    }
    return result(
      groups.flat(),
      "Dialogue · in order",
      (groups[0].length
        ? groups[0].length + " first-person matches."
        : "I couldn't find a recorded instance of you saying 'hi.'") +
        " Other or unclear uses of ‘hi’ · " +
        groups[1].length +
        ". Related greetings · " +
        groups[2].length +
        ".",
    );
  }
  if (exact)
    return result(
      pool.filter((d) =>
        (d.text + " " + d.title).toLowerCase().includes(exact),
      ),
      "Exact phrase",
    );
  if (/this (building|one)|diagnos|predict|mean about|why do|will i/.test(q))
    return result(
      [],
      "Insufficient context",
      "I can’t establish that from this question. Try a specific name, place or recorded phrase.",
    );
  if (!terms.length)
    return result(
      month || year || /nightmare|lucid|all dreams|how many dreams/.test(q)
        ? pool
        : [],
      "Archive filters",
    );
  const docs = pool.map((d) => [
    d.title || "",
    d.text,
    keys.map((k) => d[k]).join(" "),
  ]);
  let ids = [],
    vec,
    fts = true;
  try {
    ({ ids, vec } = await run({ docs, terms }));
  } catch {
    fts = false;
    docs.forEach((row, i) => {
      if (terms.some((t) => tokens(row.join(" ")).includes(t))) ids.push(i);
    });
  }
  const ranks = new Map(ids.map((id, i) => [id, i])),
    scores = pool
      .map((d, i) => ({
        i,
        d,
        v:
          vec && d.embedding?.length === vec.length
            ? vec.reduce((s, x, j) => s + x * d.embedding[j], 0)
            : 0,
      }))
      .sort((a, b) => b.v - a.v);
  let seed = pool[ids[0]],
    neighbors = new Set(
      seed && method === "hybrid"
        ? nearest(seed, pool)
            .filter((n) => n.manual || n.score > 0.32)
            .slice(0, 8)
            .map((n) => n.x)
        : [],
    );
  function typo(t, u) {
    if (t.length < 4 || Math.abs(t.length - u.length) > 1) return false;
    let a = 0,
      b = 0,
      errors = 0;
    while (a < t.length && b < u.length) {
      if (t[a] === u[b]) {
        a++;
        b++;
        continue;
      }
      if (++errors > 1) return false;
      if (t.length >= u.length) a++;
      if (t.length <= u.length) b++;
    }
    return errors + t.length - a + u.length - b <= 1;
  }
  let names = pool
    .flatMap((d) => split(d.people))
    .filter((n) => terms.join(" ") === n);
  const themes = concepts({ text: terms.join(" ") });
  let rows = scores
    .map(({ i, d, v }, j) => {
      let lex = ranks.has(i) ? 1 / (30 + ranks.get(i)) : 0,
        sem = v > 0.32 ? 1 / (30 + j) : 0;
      if (method === "semantic") return [v ? 1 / (30 + j) : 0, d];
      if (method === "lexical") return [lex, d];
      let text = docs[i].join(" ").toLowerCase(),
        hit = terms.filter((t) => tokens(text).includes(t)).length;
      if (
        !lex &&
        terms.some((t) => tokens(d.title || "").some((u) => typo(t, u)))
      )
        lex = 0.015;
      let theme = concepts(d).some(
        (t) => themes.includes(t) && terms.includes(t.toLowerCase()),
      );
      if (
        names.length &&
        !split(d.people).includes(names[0]) &&
        !tokens(d.text).includes(names[0])
      )
        return [0, d];
      if (
        /\b(?:not|never|didn't)\b/.test(q) !==
          /\b(?:not|never|didn't)\b/.test(text) &&
        terms.some(
          (t) =>
            text.includes("not " + t) ||
            text.includes("never " + t) ||
            text.includes("didn't " + t),
        )
      )
        return [0, d];
      if (/peaceful.*ended badly/.test(q)) {
        if (
          !/peace|calm|serene/.test(text) ||
          !(
            /fear|panic|terror|bad|distress|dread/.test(
              (d.after || "").toLowerCase() +
                " " +
                d.text.slice(-90).toLowerCase(),
            ) || d.nightmare === "Yes"
          )
        )
          return [0, d];
        lex += 0.08;
      }
      if (
        /couldn.t reach|(?:telephone|phone|call|contact).*(?:failed|dropped|unanswered|disconnected)/.test(
          q,
        ) &&
        /unanswered|no answer|line was dead|couldn.t reach|out of reach/i.test(
          text,
        )
      )
        lex += 0.08;
      const negated = text.match(/\b(?:not|never|didn.t|couldn.t) (\w+)/)?.[1];
      if (
        negated &&
        !/\b(?:not|never|didn.t|couldn.t)\b/.test(q) &&
        terms.some((t) => t.startsWith(negated))
      )
        return [0, d];
      if (!lex && !theme && (!sem || j > 4 || v < 0.44 || terms.length === 1))
        return [0, d];
      return [
        lex +
          sem +
          (0.035 * hit) / terms.length +
          0.04 * Number(text.includes(terms.join(" "))) +
          0.025 * Number(theme) +
          0.009 * Number(neighbors.has(d)),
        d,
      ];
    })
    .filter(([s]) => s > 0)
    .sort((a, b) => b[0] - a[0]);
  return result(
    rows.map((r) => r[1]),
    (fts ? "BM25" : "Keyword fallback") +
      (vec && scores.some((r) => r.v)
        ? " + local vectors · " +
          scores.filter((r) => r.v).length +
          "/" +
          pool.length +
          " indexed"
        : " · semantic search unavailable"),
  );
}
