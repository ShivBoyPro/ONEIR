import { createRoot, Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import { Feather, ChevronLeft, ChevronRight } from "lucide-react";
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

import { LiquidGlassTabBar } from "./liquid-glass-tab-bar";
import MapGuide from "./map-guide";
import WarpCarousel, { WARP_CAROUSEL_CARDS, WarpCard } from "./warp-carousel";
export function guide(host: HTMLElement) {
  mount(host, <MapGuide />);
}
export function statistics(
  host: HTMLElement,
  report: {
    sample: { date: string }[];
    rows: { label: string; count: number }[];
  },
) {
  const count = (label: string) =>
    report.rows.find((r) => r.label === label)?.count ?? 0;
  const totals = [
    report.sample.length,
    new Set(report.sample.map((d) => d.date)).size,
    count("Lucid"),
    count("Nightmare"),
  ];
  const cards: WarpCard[] = [
    "Dreams\nrecorded",
    "Days with\nentries",
    "Lucid\ndreams",
    "Nightmares",
  ].map((title, i) => {
    const { mesh, numeral, glow } = WARP_CAROUSEL_CARDS[i];
    return {
      title,
      value: String(totals[i]),
      mesh,
      numeral,
      glow,
      footer: i < 2 ? "Selected period" : "Marked yes",
      detail: "none",
    };
  });
  mount(host, <Statistics cards={cards} />);
}
function Statistics({ cards }: { cards: WarpCard[] }) {
  const [index, setIndex] = useState(0);
  return (
    <>
      <WarpCarousel
        index={index}
        onIndexChange={setIndex}
        cards={cards}
        autoplay={false}
        ariaLabel="Dream statistics"
        background={getComputedStyle(document.documentElement)
          .getPropertyValue("--spatial")
          .trim()}
        style={{
          minHeight: 0,
          height: "auto",
          aspectRatio: "720/440",
          maxHeight: "min(62svh,620px)",
          borderRadius: 0,
        }}
      />
      <div className="stat-controls">
        <button
          aria-label="Previous statistic"
          onClick={() => setIndex((index + cards.length - 1) % cards.length)}
        >
          <ChevronLeft size={16} />
        </button>
        <span aria-hidden="true">
          {cards[index].title} · {cards[index].value}
        </span>
        <button
          aria-label="Next statistic"
          onClick={() => setIndex((index + 1) % cards.length)}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </>
  );
}

export function periods(
  host: HTMLElement,
  value: string,
  change: (t: string) => void,
) {
  mount(host, <LiquidGlassTabBar value={value} onChange={change} />);
}
export function saveReport(host: HTMLElement) {
  mount(
    host,
    <LiquidButton type="button" data-a="SaveIssue" size="lg">
      Save report
    </LiquidButton>,
  );
}

import FrostedFolderLookbook from "./frosted-folder-lookbook";

// Typeset private excerpts locally. No external images or services.
function printSheet(label:string, value:string, i:number) {
  const canvas=document.createElement("canvas");
  canvas.width=502;
  canvas.height=759;
  const ctx=canvas.getContext("2d")!;
  ctx.fillStyle=["#27243d","#20303b","#342739","#222c33"][i];
  ctx.fillRect(0,0,502,759);
  ctx.fillStyle="#efeff6";
  ctx.font="500 24px Inter,sans-serif";
  ctx.fillText(label.toUpperCase(),36,64,425);
  ctx.font="38px Inter,sans-serif";
  let line="",y=166;
  for(const word of value.trim().split(/\s+/)){
    if(line && ctx.measureText(line+" "+word).width>424){
      ctx.fillText(line,36,y,424);
      y+=51;
      line="";
    }
    if(y>680){line="…";break}
    line+= (line?" ":"")+word;
  }
  ctx.fillText(line,36,y,424);
  return {title:label,code:"0"+(i+1),image:canvas,alt:value};
}
export function dreamFolder(host:HTMLElement, date:string, rows:[string,string][]) {
  mount(host,<FrostedFolderLookbook title="ONEIR" subtitle="Dream archive" line={date}
    footer={date} wordmark="Oneir" height="340px" background="transparent"
    tint="#aba1dd" openLabel="Open dream folder" closeLabel="Close dream folder"
    sheets={rows.filter(([,value])=>value?.trim()).slice(0,4).map(([label,value],i)=>printSheet(label,value,i))} />);
}
