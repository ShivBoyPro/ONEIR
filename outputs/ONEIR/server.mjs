import { indexQuery } from "./search.mjs";
import http from "node:http";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import * as s from "./storage.mjs";
import { all, run, transaction } from "./storage.mjs";
import { position, analyze } from "./analysis.mjs";
const port = Number(process.env.PORT || 4731),
  host = "127.0.0.1:" + port,
  J = JSON.stringify,
  P = JSON.parse;
if (process.argv[2] === "restore") {
  s.restore(process.argv[3]);
  console.log("Restore verified");
  process.exit();
}
let warning = "",
  busy = false,
  identity;
function copy() {
  try {
    const f = fs.statSync(s.file);
    if (f.ino !== identity.ino || f.dev !== identity.dev) throw Error();
    s.backup();
    warning = "";
  } catch {
    warning = "Backup incomplete. Check disk space and external destination.";
  }
}
function connect() {
  s.open();
  identity = fs.statSync(s.file);
  run("update analysis set status='queued' where status='running'");
  copy();
}
if (fs.existsSync(s.root) && fs.readdirSync(s.root).length) connect();
const profile = () => P(all("select prefs from profile")[0].prefs);
function dreams() {
  const embeddings = new Map(
    all(
      "select id,v,json_extract(result,'$.embedding') embedding,max(job) from analysis where status='done' and json_type(result,'$.embedding')='array' group by id,v",
    ).map((r) => [r.id + ":" + r.v, P(r.embedding)]),
  );
  return all("select id,max(v) v,data,xyz from revision group by id")
    .map((r) => ({
      ...P(r.data),
      id: r.id,
      v: r.v,
      xyz: P(r.xyz),
      embedding: embeddings.get(r.id + ":" + r.v),
    }))
    .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
}
function state() {
  return {
    prefs: profile(),
    dreams: dreams(),
    drafts: Object.fromEntries(
      all("select * from draft").map((r) => [r.slot, P(r.data)]),
    ),
    reports: all("select data from report order by rowid desc").map((r) =>
      P(r.data),
    ),
    jobs: all("select id,status,max(job) job from analysis group by id"),
    backup: s.copies().at(-1),
    warning,
    external: !!process.env.ONEIR_EXTERNAL,
  };
}
async function worker() {
  if (!s.db || busy) return;
  busy = true;
  try {
    const job = all(
      "select * from analysis where status='queued' order by job limit 1",
    )[0];
    if (!job) return;
    run("update analysis set status='running' where job=?", job.job);
    try {
      const d = P(
        all("select data from revision where id=? and v=?", job.id, job.v)[0]
          .data,
      );
      const result = await analyze(
        d,
        dreams().filter((x) => x.id !== job.id),
        profile(),
      );
      run(
        "update analysis set status='done',result=? where job=?",
        J(result),
        job.job,
      );
    } catch {
      run("update analysis set status='failed' where job=?", job.job);
    }
    copy();
  } catch {
    warning = "Unable to process analysis";
  } finally {
    busy = false;
  }
}
setInterval(worker, 700);
setInterval(() => {
  if (s.db) copy();
}, 86400000);
function api(action, b) {
  if (!s.db) {
    if (action === "state")
      return {
        setup: true,
        dreams: [],
        drafts: {},
        prefs: {},
        jobs: [],
        reports: [],
      };
    if (action !== "setup" || !b.name.trim() || b.name.length > 80)
      throw Error();
    s.create(b.name);
    connect();
  }
  const current = fs.statSync(s.file);
  if (
    !current.size ||
    identity.dev !== current.dev ||
    identity.ino !== current.ino
  )
    throw Error();
  if (action === "export") return s.dump();
  if (action === "history")
    return {
      versions: all("select * from revision where id=? order by v desc", b.id),
      jobs: all("select * from analysis where id=? order by job desc", b.id),
    };
  if (action === "draft") {
    run("insert or replace into draft values(?,?)", b.slot, J(b.data));
    return {};
  }
  if (action === "discard") run("delete from draft where slot=?", b.slot);
  if (action === "save") {
    const d = b.data;
    if (
      typeof d.text !== "string" ||
      !d.text.trim() ||
      !/^\d{4}-\d\d-\d\d$/.test(d.date) ||
      Object.values(d).some((x) => typeof x !== "string")
    )
      throw Error();
    const id = b.id || randomUUID(),
      v = b.v + 1;
    transaction(() => {
      const prev = all(
        "select * from revision where id=? order by v desc limit 1",
        id,
      )[0];
      if ((prev?.v || 0) !== b.v) throw Error("Conflict");
      run(
        "insert into revision values(?,?,?,?,?)",
        id,
        v,
        new Date().toISOString(),
        J(d),
        prev?.xyz || J(position(d, dreams())),
      );
      run("insert into analysis(id,v,status) values(?,?,'queued')", id, v);
      run("delete from draft where slot=?", b.id || "new");
    });
  }
  if (action === "tag") {
    if (
      !["people", "places", "objects", "during", "after", "themes"].includes(
        b.k,
      )
    )
      throw Error();
    transaction(() => {
      for (let id of b.ids) {
        let r = all(
            "select * from revision where id=? order by v desc limit 1",
            id,
          )[0],
          d = P(r.data);
        let values = d[b.k]
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t.toLowerCase() !== b.old);
        if (b.name) values.push(b.name);
        d[b.k] = [...new Set(values)].join(", ");
        run(
          "insert into revision values(?,?,?,?,?)",
          id,
          r.v + 1,
          new Date().toISOString(),
          J(d),
          r.xyz,
        );
        run(
          "insert into analysis(id,v,status) values(?,?,'queued')",
          id,
          r.v + 1,
        );
      }
    });
    copy();
  }
  if (action === "retry")
    run(
      "insert into analysis(id,v,status) select id,v,'queued' from revision where id=? and not exists(select 1 from analysis where id=? and status in ('queued','running')) order by v desc limit 1",
      b.id,
      b.id,
    );
  if (action === "profile") {
    if (!b.name.trim() || !Number.isInteger(b.keep) || b.keep < 3)
      throw Error();
    run("update profile set prefs=?", J(b));
  }
  if (action === "report")
    run("insert into report values(?,?)", randomUUID(), J(b));
  if (["profile", "report", "save", "backup", "discard"].includes(action))
    copy();
  return state();
}
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  png: "image/png",
};
http
  .createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self';style-src 'self' 'unsafe-inline'; frame-ancestors 'none';object-src 'none';base-uri 'none';form-action 'none'",
    );
    try {
      if (
        req.headers.host !== host ||
        req.headers["sec-fetch-site"] === "cross-site"
      )
        throw Error();
      if (req.method === "GET") {
        let f = req.url === "/" ? "index.html" : req.url.slice(1);
        if (!/^[\w-]+\.(js|html|css|woff2|png)$/.test(f)) {
          res.writeHead(404);
          return res.end();
        }
        res.setHeader("Content-Type", types[f.split(".")[1]]);
        return res.end(
          fs.readFileSync(new URL("./public/" + f, import.meta.url)),
        );
      }
      if (
        req.method !== "POST" ||
        req.headers.origin !== "http://" + host ||
        req.headers["content-type"] !== "application/json"
      )
        throw Error();
      let raw = "";
      req.setEncoding("utf8");
      for await (let chunk of req) {
        raw += chunk;
        if (raw.length > 16000000) throw Error();
      }
      res.setHeader("Content-Type", "application/json");
      if (req.url === "/retrieve") return res.end(J(await indexQuery(P(raw))));
      if (req.url === "/models") {
        try {
          const r = await fetch("http://127.0.0.1:11434/api/tags", {
            redirect: "error",
            signal: AbortSignal.timeout(1200),
          });
          return res.end(
            J({ models: (await r.json()).models.map((m) => m.name) }),
          );
        } catch {
          return res.end('{"models":[]}');
        }
      }
      res.end(J(api(req.url.slice(1), P(raw))));
    } catch (e) {
      res.writeHead(e.message === "Conflict" ? 409 : 400);
      res.end("{}");
    }
  })
  .listen(port, "127.0.0.1", () => console.log("ONEIR  http://" + host));
