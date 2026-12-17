import { createRoot, Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState } from "react";
import { Feather, ChevronLeft, ChevronRight } from "lucide-react";
import {FloatingDock} from "./floating-dock";
import {Orbit,BookOpen,Clock3,Network,ChartNoAxesColumn,FileText,Sparkles,Settings,Plus,Star} from "lucide-react";
import DreamMorphCard from "./reading-morph-card";
import DreamsGlobe from "./dreams-globe";
import VelvetHaze from "./velvet-haze";
import {ArtCanvas,ArtPreset} from "./glass-folder-cards";
const destinations={Universe:Orbit,Journal:BookOpen,Favorites:Star,Timeline:Clock3,Connections:Network,Insights:ChartNoAxesColumn,Reports:FileText,Ask:Sparkles,Settings};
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
    <div className="oneir-dock" role="navigation" aria-label="Primary">
      <FloatingDock items={Object.entries(destinations).map(([href,Icon])=>({
        title:labels[href],href,active:href===page,icon:<Icon width="100%" height="100%" aria-hidden/>
      }))}/>
    </div>,
  );
  mount(
    document.querySelector("#compose")!,
    <LiquidButton
      data-a="Record"
      size="icon"
      title={draft ? "Resume draft" : "Record a dream"}
      aria-label={draft ? "Resume draft" : "Record a dream"}
    >
      <Feather />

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

type Dream = RecordView & {text:string; tone:string; category:string; recurring:string[]};
export function dreamCard(host: HTMLElement,d:Dream,read:()=>void) {
  const words=d.text.trim().split(/\s+/).filter(Boolean).length;
  const summary=d.text.trim().split(/(?<=[.!?])\s+/).slice(0,2).join(" ");
  const scenes=[d.category,d.tone,...d.recurring].filter(x=>x!=="—");
  const palettes:ArtPreset[]=["glacier","verdant","ember"];
  const start=/water|ocean|rain/i.test(d.category)?0:/nature|home/i.test(d.category)?1:hashString(d.category)%3;
  mount(host,<DreamMorphCard title={d.title} author={d.date}
    synopsis={summary} stats={[
      {label:"Tone",value:d.tone},
      {label:"Category",value:d.category},
      {label:"Recurring",value:d.recurring[0]||"—"},
      {label:"Words",value:String(words),restOnly:true},
    ]}
    scenes={palettes.map((_,i)=>{
      const topic=scenes[i]||d.title;
      return {alt:"Abstract dream artwork · "+topic,art:<ArtCanvas
        art={palettes[(start+i)%3]} seed={hashString(d.id+d.text+topic+i)}
        w={560} h={540} density={1} priority={i}/>};
    })} onResume={read} width="100%" height="min(544px, 71dvh)" />);
}

type Entry = RecordView & {text:string; tone:string};
function Journal({entries}:{entries:Entry[]}) {
  const [selected,setSelected]=useState<string|null>(entries[0]?.id??null);
  const [limit,setLimit]=useState(24);
  const active=selected && !entries.some(e=>e.id===selected)?entries[0]?.id:selected;
  return <div className="journal-layout">
    <div className="journal-list">
      {!entries.length && <p>No matching dreams.</p>}
      {entries.slice(0,limit).map((d,i)=>{
        const open=active===d.id;
        return <section key={d.id}>
          <button className="entry" aria-expanded={open} aria-controls={"entry-"+i}
            onClick={()=>setSelected(open?null:d.id)}>
            {open && <VelvetHaze height="100%" preset="chrome" maxDpr={1} className="tab-haze"/>}
            <b>{String(i+1).padStart(2,"0")}</b>
            <span>{d.title}<small>{d.date}</small></span>
            <Plus size={17} strokeWidth={1.35}/>
          </button>
          <div id={"entry-"+i} className="journal-excerpt" aria-hidden={!open}>
            <div><p>{d.text}{d.text.length===180?"…":""}</p>
              <button tabIndex={open?0:-1} data-a={"Read:"+d.id}>View Dream</button>
            </div>
          </div>
        </section>
      })}
      {entries.length>limit && <button onClick={()=>setLimit(limit+24)}>Show more dreams</button>}
    </div>

  </div>
}
export function journal(host:HTMLElement,entries:Entry[]) {
  mount(host,<Journal entries={entries}/>);
}

import { ExpandableTabs } from "./expandable-tabs"
import { ElasticGallery } from "./elastic-gallery"

export function favorites(host:HTMLElement, records:RecordView[]){
  mount(host,<>{Array.from({length:Math.ceil(records.length/5)},(_,i)=>
    <ElasticGallery key={i} items={records.slice(i*5,i*5+5).map(d=>({...d,category:d.date}))}/>)}</>)
}

export function explore(host:HTMLElement, count:number, latest?:RecordView){
  const panels:[string,typeof Orbit,[string,string][]][]=[
    ["Dreams",BookOpen,[["Index",count+" dreams"],["Search","Search dreams"],["Record","New dream"]]],
    ["Themes",Network,[["Connections:3","Recurring themes"],["Connections:4","Emotions"]]],
    ["Timeline",Clock3,[["Timeline","Browse by date"],...(latest?[[`Read:${latest.id}`,"Latest dream"] as [string,string]]:[])]],
    ["Graph",Orbit,[["Map","Open dream graph"],["MapGuide","Movement guide"]]],
    ["Settings",Settings,[["Switch","Switch archive"],["Settings","Appearance & data"]]]
  ]
  mount(host,<>
    <DreamsGlobe/>
    <div className="explore-tools">
      <ExpandableTabs items={panels.map(([label,Icon,actions])=>({
        id:label,label,icon:<Icon size={16}/>,
        content:<div className="explore-actions">{actions.map(([key,text])=>
          <button key={key} data-a={key}>{text}</button>)}</div>
      }))}/>
    </div>
  </>)
}
