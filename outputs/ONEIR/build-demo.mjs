import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
const scenes = [
  [
    "Water",
    "Tidal library",
    "The tide was climbing the shelves",
    "I put the dry books into a lifeboat",
    "I could read the spines beneath the surface",
  ],
  [
    "Travel",
    "North platform",
    "My train left without me",
    "I followed the rails past a row of beds",
    "The conductor handed me a ticket dated tomorrow",
  ],
  [
    "Home",
    "Blue stairwell",
    "Each landing opened into the same kitchen",
    "I tried to remember which door led outside",
    "The stairs folded into a wooden box",
  ],
  [
    "School",
    "Glass school",
    "I was due to teach a class I had never taken",
    "I looked for my name on the seating plan",
    "The students were drawing portraits of me asleep",
  ],
  [
    "Nature",
    "Orchard",
    "Every tree was bearing a different kind of clock",
    "I picked one that still ticked",
    "The ground shook whenever the hour changed",
  ],
  [
    "Music",
    "Radio tower",
    "A choir was tuning the aerial",
    "I was asked to hum the missing note",
    "Our voices came back to us much older",
  ],
  [
    "Flight",
    "East pier",
    "The wind lifted me off the pier",
    "I tried to steer by opening my hands",
    "Below me the fishing boats looked like stitches",
  ],
  [
    "Work",
    "Night bakery",
    "We were baking loaves for an empty town",
    "I made a tiny village from the last dough",
    "A light went on in one of its windows",
  ],
  [
    "Loss",
    "Museum",
    "My shadow had been put on display",
    "I asked the guard to unlock the case",
    "It walked away before I could catch it",
  ],
  [
    "Pursuit",
    "Winter market",
    "Footsteps followed me between the stalls",
    "I hid under a table piled with oranges",
    "Only a pair of wet shoes came past",
  ],
];
let hard = [
  "I said, “Hi,” to Mira.",
  "Mira said hi to me.",
  "I never said hi.",
  "I said hello at the gate.",
  "I picked up the phone. The line was dead.",
  "I couldn't reach my brother.",
  "I did not swim in the ocean.",
  "I swam across a lake.",
  "I had to train the dog.",
  "A train pulled into the station.",
  "I saw Alex from class.",
  "Another Alex, the gardener, was outside.",
  "I found the spiral staircase again in a building with no address.",
  "Behind the green door was that same spiral staircase. I still didn’t know where I was.",
];
let rows = Array.from({ length: 970 }, (_, i) => {
  let k = i % 10,
    j = Math.floor(i / 10),
    [themes, places, a, b, c] = scenes[k];
  let people = [
      "Mira",
      "Alex",
      "Grandma",
      "Jo",
      "Sam",
      "the gardener",
      "my brother",
      "the pilot",
      "a child",
      "a stranger",
      "Noor",
    ][j % 11],
    objects = [
      "silver watch",
      "paper map",
      "shell",
      "faded photograph",
      "matchbox",
      "brass key",
      "postcard",
      "blue thread",
      "missing page",
    ][Math.floor(j / 11)];
  let during = ["Joy", "Anxiety", "Calm", "Wonder", "Confusion", "Grief"][
    i % 6
  ];
  let text =
    hard[i] ||
    [
      a + ".",
      [
        "Beside me, " + people + " held a " + objects + ".",
        "I found a " + objects + " in my pocket and gave it to " + people + ".",
        people + " had left me a " + objects + " and a note asking me to stay.",
      ][j % 3],
      j % 2 ? b + "." : c + ".",
      [
        "I woke before I could reply.",
        "For once I wanted to stay.",
        "Everything went silent.",
        "I knew then that I was dreaming.",
        "When I looked again, I was alone.",
        "I was relieved to see the dawn.",
      ][(j + k) % 6],
    ].join(" ");
  let angle = k * 2.4,
    r = 0.5 + Math.sqrt(j) * 0.1;
  return {
    id: "sample-" + i,
    date: new Date(Date.UTC(2026, 5, 25 - i)).toISOString().slice(0, 10),
    v: 1,
    text,
    title: hard[i] ? text.slice(0, 36) : places + " · " + objects,
    people: i < 14 ? "" : people,
    objects: i < 14 ? "" : objects,
    places: i < 14 ? "" : places,
    themes: i < 14 ? "" : themes,
    during: i < 14 ? "" : during,
    nightmare: i % 17 ? "No" : "Yes",
    xyz: [
      Math.cos(angle) * 3 + r * Math.sin(j * 2.4),
      Math.sin(angle) * 2.5 + r * Math.cos(j * 2.4),
      Math.sin(k * 5) + Math.cos(j * 4) * r,
    ],
  };
});
let proc = spawnSync("./oneir-embed", [], {
  input: rows.map((d) => JSON.stringify(d.text)).join("\n") + "\n",
  maxBuffer: 20000000,
  encoding: "utf8",
});
if (proc.status !== 0) throw Error(proc.stderr);
proc.stdout
  .trim()
  .split("\n")
  .forEach((s, i) => (rows[i].embedding = JSON.parse(s)));
writeFileSync("public/extended.js", "export default " + JSON.stringify(rows));
