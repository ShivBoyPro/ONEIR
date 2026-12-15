import { createRoot, Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { Feather } from "lucide-react";
import MinimalistDock from "./minimal-dock";
import { LiquidButton } from "./liquid-glass-button";
import FlipText from "./flip-text";
import GlassFolder, { hashString } from "./glass-folder-cards";

const roots = new Map<Element, Root>();
function mount(host: Element, content: React.ReactNode) {
  const root = roots.get(host) ?? createRoot(host);
  roots.set(host, root);
  flushSync(() => root.render(content));
}
export function release() {
  for (const [host, root] of roots)
    if (!host.isConnected) {
      root.unmount();
      roots.delete(host);
    }
}
export function navigation(
  page: string,
  labels: Record<string, string>,
  draft: boolean,
) {
  mount(
    document.querySelector("#destinations")!,
    <MinimalistDock page={page} labels={labels} />,
  );
  mount(
    document.querySelector("#compose")!,
    <LiquidButton
      data-a="Record"
      size="lg"
      aria-label={draft ? "Resume draft" : "Record a dream"}
    >
      <Feather />
      {draft ? "Resume" : "Record"}
    </LiquidButton>,
  );
}
export function heading(el: HTMLElement, title: string) {
  mount(
    el,
    <FlipText as="span" duration={340} stagger={14} angle={-55}>
      {title}
    </FlipText>,
  );
}
type RecordView = { id: string; date: string; title: string };
export function collections(
  host: HTMLElement,
  rows: [string, RecordView[]][],
  read: (id: string) => void,
  all: (i: number) => void,
) {
  const presets = ["glacier", "aurora", "verdant"] as const;
  mount(
    host,
    rows.map(([name, records], i) => (
      <section key={name}>
        <GlassFolder
          label={name}
          tone="dark"
          width={226}
          action="none"
          seed={hashString(name)}
          art={presets[i]}
          files={records.map(({ date, title }, j) => ({
            name: title,
            meta: date,
            art: presets[j % 3],
          }))}
          meta={records.length + (records.length === 1 ? " dream" : " dreams")}
          onFileSelect={(_, j) => read(records[j].id)}
        />
        <button type="button" onClick={() => all(i)}>
          View all {records.length} · {name}
        </button>
      </section>
    )),
  );
}
