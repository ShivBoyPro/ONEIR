import { createRoot, Root } from "react-dom/client";
import { flushSync } from "react-dom";
import { useState, useEffect } from "react";
import { Search, ArrowUpRight, ArrowRight, Feather, ChevronLeft, ChevronRight } from "lucide-react";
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
    if (!host.isConnected && !host.closest("[data-retained]")) {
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
  mount(document.querySelector("#quick")!,<button data-a="Quick" aria-label="Search dreams and commands" aria-keyshortcuts="Meta+k Control+k">
    <Search aria-hidden/>Search dreams<Kbd>⌘ K</Kbd>
  </button>)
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
          maxHeight: "clamp(300px,calc(100svh - 478px),550px)",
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

type Entry = RecordView & {text:string; tone:string;favorite:boolean};
function Journal({entries,blank}:{entries:Entry[];blank:boolean}) {
  const [selected,setSelected]=useState<string|null>(entries[0]?.id??null);
  const [limit,setLimit]=useState(24);
  const active=selected && !entries.some(e=>e.id===selected)?entries[0]?.id:selected;
  if(blank) return <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon"><BookOpen/></EmptyMedia>
      <EmptyTitle>Your journal is empty</EmptyTitle>
      <EmptyDescription>Start with a place, a feeling or a detail you remember.</EmptyDescription>
    </EmptyHeader>
    <button className="primary" data-a="Record"><Feather/>Record your first dream</button>
  </Empty>
  return <div className="journal-layout">
    <div className="journal-list">
      {!entries.length && <Empty><EmptyHeader><EmptyTitle>No dreams found</EmptyTitle><EmptyDescription>Try a shorter search or clear the filters.</EmptyDescription></EmptyHeader><button data-a="Journal">Clear filters</button></Empty>}
      {entries.slice(0,limit).map((d,i)=>{
        const open=active===d.id;
        return <section key={d.id}>
          <button className="entry" aria-expanded={open} aria-controls={"entry-"+i}
            onClick={()=>setSelected(open?null:d.id)}>
            {open && <VelvetHaze height="100%" preset="chrome" maxDpr={1} className="tab-haze"/>}
            <b>{String(i+1).padStart(2,"0")}</b>
            <span>{d.title}<small>{d.date}{d.tone?" · "+d.tone:""}</small></span>
            <Plus size={17} strokeWidth={1.35}/>
          </button>
          <div id={"entry-"+i} className="journal-excerpt" aria-hidden={!open}>
            <div><p>{d.text}</p>
              <button tabIndex={open?0:-1} data-a={"Read:"+d.id}>View Dream <ArrowRight/></button>
              <button className="star-entry" tabIndex={open?0:-1} aria-pressed={d.favorite} data-a={"Star:"+d.id}><Star/>Favorite</button>
            </div>
          </div>
        </section>
      })}
      {entries.length>limit && <button onClick={()=>setLimit(limit+24)}>Show more dreams</button>}
    </div>

  </div>
}
export function journal(host:HTMLElement,entries:Entry[],blank=false) {
  mount(host,<Journal entries={entries} blank={blank}/>);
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
    <div className="graph-action">
      <button data-a={count?"Map":"Record"}>
        {count?"Open dream graph":"Record your first dream"} <ArrowUpRight aria-hidden/>
      </button>
      {count>0 && <button data-a="Index">{count.toLocaleString("en-US")} {count===1?"dream":"dreams"}</button>}
    </div>
    <div className="explore-tools">
      <ExpandableTabs items={panels.map(([label,Icon,actions])=>({
        id:label,label,icon:<Icon size={16}/>,
        content:<div className="explore-actions">{actions.map(([key,text])=>
          <button key={key} data-a={key}>{text}</button>)}</div>
      }))}/>
    </div>
  </>)
}

import { Command, CommandInput, CommandList, CommandGroup, CommandItem, CommandEmpty } from "./command"
import { Kbd } from "./kbd"
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyMedia } from "./empty"
import { AnimatedBackground } from "./animated-background"
import { useReducedMotion } from "motion/react"

export function emptyFavorites(host:HTMLElement){
  mount(host,<Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon"><Star/></EmptyMedia>
      <EmptyTitle>No favorites yet</EmptyTitle>
      <EmptyDescription>Choose the star beside a journal entry to keep it here.</EmptyDescription>
    </EmptyHeader>
    <button className="primary" data-a="Journal">Browse journal <ArrowRight/></button>
  </Empty>)
}

type FinderProps = {
  recent:RecordView[]
  lookup:(query:string)=>Promise<RecordView[]>
  commands:[string,string][]
  choose:(action:string)=>void
}
function Finder({recent,lookup,commands,choose}:FinderProps){
  const [input,setInput]=useState("")
  const query=input.trim()
  const [result,setResult]=useState<{query:string; rows:RecordView[];error?:boolean}>()
  useEffect(()=>{
    if(!query) return
    let current=true
    const timer=setTimeout(async()=>{
      try{
        const rows=await lookup(query)
        if(current)setResult({query,rows})
      }catch{
        if(current)setResult({query,rows:[],error:true})
      }
    },140)
    return ()=>{current=false;clearTimeout(timer)}
  },[query,lookup])
  const pending=!!query && result?.query!==query
  const rows=!query?recent:pending?[]:result?.rows||[]
  const actions=commands.filter(([name])=>name.toLowerCase().includes(query.toLowerCase()))
  return <Command label="Dreams and actions" loop shouldFilter={false}>
    <CommandInput autoFocus value={input} onValueChange={setInput} placeholder="Search dreams or type a command…"/>
    <CommandList key={query} aria-busy={pending}>
      {pending && <p role="status">Searching…</p>}
      {!pending && <CommandEmpty>{query && result?.error?"Search unavailable. Try again.":"No matches. Try a title, date or theme."}</CommandEmpty>}
      {rows.length>0 && <CommandGroup heading={query?"Dreams":"Recent dreams"}>
        {rows.map(d=><CommandItem key={d.id} value={"dream-"+d.id} onSelect={()=>choose("Read:"+d.id)}>
          <BookOpen/><span>{d.title}</span><small>{d.date}</small>
        </CommandItem>)}
      </CommandGroup>}
      {actions.length>0 && <CommandGroup heading="Actions">
        {actions.map(([label,key])=><CommandItem key={key} value={key} onSelect={()=>choose(key)}>
          <ArrowUpRight/>{label}
        </CommandItem>)}
      </CommandGroup>}
    </CommandList>
    <div className="finder-help"><Kbd>↑ ↓</Kbd> Navigate <Kbd>↵</Kbd> Open <Kbd>esc</Kbd> Close</div>
  </Command>
}
export function finder(host:HTMLElement,props:FinderProps){mount(host,<Finder {...props}/>)}

function Prompts({questions}:{questions:string[]}){
  const reduced=useReducedMotion()
  return <AnimatedBackground enableHover className="prompt-bg" transition={reduced?{duration:0}:{type:"spring",stiffness:390,damping:36}}>
    {questions.map((q,i)=><button key={q} data-id={String(i)} data-a={"Example:"+i}>{q}<ArrowUpRight/></button>)}
  </AnimatedBackground>
}
export function prompts(host:HTMLElement,questions:string[]){mount(host,<Prompts questions={questions}/>)}
