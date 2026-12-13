import fs from "node:fs";
import { position, analyze } from "./analysis.mjs";
const dreams = [];
for (const line of fs.readFileSync("dreams.txt", "utf8").trim().split("\n")) {
  const i = dreams.length,
    [title, people, places, objects, themes, during, text] = line.split("|");
  const date = new Date(
    Date.UTC(
      2026,
      6,
      1 +
        [
          0, 6, 14, 25, 33, 38, 43, 47, 52, 63, 71, 80, 92, 95, 102, 107, 112,
          119, 123, 127, 133, 137, 141, 145, 150, 154, 156, 158, 161, 163,
        ][i],
    ),
  )
    .toISOString()
    .slice(0, 10);
  let d = {
    id: "demo-" + i,
    v: 1,
    date,
    time: "",
    title,
    people,
    places,
    objects,
    themes,
    during,
    text,
    after: ["Quiet", "Alert", "Sleepy"][i % 3],
    vivid: String(2 + ((i * 3) % 4)),
    clarity: String(2 + (i % 4)),
    lucid: [5, 13, 23].includes(i) ? "Yes" : "No",
    nightmare: during === "Fear" ? "Yes" : "No",
  };
  d.xyz = position(d, dreams);
  d.analysis = await analyze(d, dreams, {});
  d.analysis.date = date;
  d.embedding = d.analysis.embedding;
  delete d.analysis.embedding;
  dreams.unshift(d);
}
console.log(
  dreams.length,
  dreams.filter((d) => d.embedding).length,
  Math.min(...dreams.map((d) => d.text.split(" ").length)),
);
fs.writeFileSync(
  "public/fiction.js",
  "export default " + JSON.stringify(dreams),
);
