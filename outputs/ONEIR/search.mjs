import { DatabaseSync } from "node:sqlite";
import { embed } from "./embedding.mjs";
export async function indexQuery({ terms, docs }) {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("CREATE VIRTUAL TABLE f USING fts5(title,body,tags);BEGIN");
    let insert = db.prepare(
      "INSERT INTO f(rowid,title,body,tags) VALUES(?,?,?,?)",
    );
    docs.forEach((row, i) => insert.run(i + 1, ...row));
    db.exec("COMMIT");
    const match = terms
      .slice(0, 32)
      .map((t) => '"' + t.replaceAll('"', '""') + '"')
      .join(" OR ");
    const ids = match
      ? db
          .prepare("SELECT rowid FROM f WHERE f MATCH ? ORDER BY bm25(f,5,1,3)")
          .all(match)
          .map((r) => r.rowid - 1)
      : [];
    return { ids, vec: match ? await embed(terms.join(" ")) : null };
  } finally {
    db.close();
  }
}
