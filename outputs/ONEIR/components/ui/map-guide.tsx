import { useState } from "react";
import VelvetHaze from "./velvet-haze";
import { Plus, X } from "lucide-react";
const questions = [
  [
    "What do the points mean?",
    "Each dot is one dream. The dots form the continents. Nearby dreams in the archive tend to appear together. Positions are symbolic. Dashed arcs link dreams with a shared theme.",
  ],
  [
    "How do I move around?",
    "Drag to look around. Scroll or pinch to zoom. The XYZ indicator shows your orientation.",
  ],
  [
    "How do I read a dream?",
    "Select a marker to open its entry. With the map focused, use the arrow keys to move between dreams. Press Escape to close the reader.",
  ],
  [
    "How do I find a dream?",
    "Search for words you remember or use Filters to narrow the archive. The magnifying glass opens the full dream index.",
  ],
  [
    "How do I get back?",
    "Choose Reset globe to see the whole Earth. Press 0 while the map has focus for the same view.",
  ],
];
export default function MapGuide() {
  const [active, setActive] = useState(0);
  return (
    <div className="guide">
      <div className="guide-copy">
        <h2 id="dialog-title">Map guide</h2>
        <div>
          {questions.map(([title, body], i) => (
            <section key={title}>
              <button
                aria-expanded={active === i}
                aria-controls={"guide-" + i}
                onClick={() => setActive(active === i ? -1 : i)}
              >
                <b>0{i + 1}</b>
                {title}
                <Plus size={17} strokeWidth={1.35} />
              </button>
              <div id={"guide-" + i} aria-hidden={active !== i}>
                <div>
                  <p>{body}</p>
                </div>
              </div>
            </section>
          ))}
        </div>
      </div>
      <div className="guide-art" aria-hidden="true">
        <VelvetHaze height="100%" preset={["velvet","aqua","rose","chrome","ember"][active] || "velvet"} />
      </div>
      <button
        className="guide-close"
        data-a="Close"
        aria-label="Close map guide"
      >
        <X size={18} />
      </button>
    </div>
  );
}
