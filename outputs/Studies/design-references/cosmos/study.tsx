import {createRoot} from 'react-dom/client'
import {useEffect, useState, useRef} from 'react'
import {Search, SlidersHorizontal, Focus, Plus, Minus, ArrowLeft, X, Feather} from 'lucide-react'
import {MotionConfig, useReducedMotion} from 'motion/react'
import {MorphingPopover, MorphingPopoverTrigger, MorphingPopoverContent} from '../../Hybrid/Motion/components/core/morphing-popover'
import {ArchiveGalaxy} from './framing'
import {split, nearest} from '../../public/graph'
import {MorphingDialog, MorphingDialogTrigger, MorphingDialogContainer, MorphingDialogContent, MorphingDialogTitle, MorphingDialogClose} from '../../Hybrid/Motion/components/core/morphing-dialog'
import {Galaxy} from '../../Hybrid/Motion/cine/galaxy'
import {addPlane} from '../../Hybrid/Motion/plane'
import fields from '../../Hybrid/Explore/cineverse/fields.json'
import fiction from '../../public/fiction'
import extended from '../../public/extended'

const specimen = new URLSearchParams(location.search).has('specimen')
const rough = new URLSearchParams(location.search).get('version') === '1'
const params = new URLSearchParams(location.search)
const count = params.get('size') === '30' ? 30 : 1000
const baseline = params.has('cineverse')
const materialReview = params.has('material')
const verify = params.has('verify')
const field = fields[count]
const records = [...fiction, ...extended].filter(dream => field.points[dream.id])
const stars = new Float32Array(records.flatMap(dream => field.points[dream.id].slice(5)))
const points = records.map(dream => {
  const [category, , x3, y3, z3] = field.points[dream.id]
  return {...dream, category: category || 'Unclassified', x3, y3, z3, keywords: split(dream.themes), similar: []}
})

function Study(){
  const canvas = useRef<HTMLCanvasElement>(null)
  const galaxy = useRef<Galaxy>()
  const search = useRef<HTMLInputElement>(null)
  const recordButton = useRef<HTMLButtonElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const [finish, setFinish] = useState(params.get('material') || 'smoked')
  const [opaque, setOpaque] = useState(false)
  const [searchOpen, showSearch] = useState(specimen)
  const [menu, showMenu] = useState(false)
  const [query, setQuery] = useState('')
  const [draftSaved, setDraftSaved] = useState(false)
  const [selection, select] = useState<number|null>(null)
  const reducedMotion = useReducedMotion()
  const matching = records.map(record => [record.title, record.text, record.people, record.places, record.themes, record.date]
    .join(' ').toLowerCase().includes(query.toLowerCase()))
  const suggestions = matching.flatMap((match, index) => match ? [index] : []).slice(0, 4)
  const closeSearch = () => { showSearch(false); search.current?.blur() }

  function pick(index: number){
    const related = nearest(records[index], records).filter(result => result.manual || result.score > .09).slice(0,3)
    galaxy.current?.setSelection(index,-1,index,related.map(({x})=>records.indexOf(x)))
    galaxy.current?.focusFilm(index)
    select(index)
    closeSearch()
  }

  useEffect(() => {
    if (!canvas.current) return
    const Renderer = baseline ? Galaxy : ArchiveGalaxy
    const visibleViewport = () => {
      const header = document.querySelector('.chrome')?.getBoundingClientRect()
      const panel = document.querySelector('.selected')?.getBoundingClientRect()
      const bottom = Math.max((header?.bottom ?? 0) + 80, (panel?.top ?? innerHeight) - 16)
      const margin = innerWidth <= 760 ? 16 : 38
      return {left:margin, right:innerWidth-margin, top:Math.min(bottom-40,(header?.bottom ?? 0)+16), bottom}
    }
    const map = new Renderer(canvas.current, {
      compact: () => innerWidth < 760,
      viewport: visibleViewport,
      onSelect: pick, onHistory: () => {}, onHover: () => {}, onIntent: () => {},
      onZoom: () => {
        const rendered = document.documentElement.dataset
        if (!rendered.mapReady) rendered.mapReady = 'true'
        if (verify) document.dispatchEvent(new CustomEvent('archive-frame', {detail: map}))
      },
    })
    galaxy.current = map
    map.labelMode = baseline ? 'all' : 'archive'
    if (!baseline) map.renderer.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--spatial').trim())
    map.load({points, meta:{},
      stellarField:{appearance:stars, config:baseline ? field.config : {...field.config, pointSize:count===30 ? 1.5 : 1.3, brightness:count===30 ? 1.65 : 1.45}}})
    if (!baseline) addPlane(map)
    const resize = () => map.resize()
    resize()
    map.render()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  useEffect(() => { galaxy.current?.setVisible(matching) }, [query])
  useEffect(() => { document.documentElement.dataset.opaque=String(opaque) }, [opaque])
  useEffect(() => { galaxy.current?.offsetCamera(); galaxy.current?.request() }, [selection])
  useEffect(() => { recordButton.current?.setAttribute('aria-label','Record a dream') }, [])

  const tools = [
    {name:'Fit all', detail:'Return to the archive view', icon:Focus, run:()=>{setQuery(''); select(null); galaxy.current?.setSelection(-1); requestAnimationFrame(()=>galaxy.current?.fit())}},
    {name:'Zoom in', detail:'Move closer to the current group', icon:Plus, run:()=>galaxy.current?.zoom(1.32)},
    {name:'Zoom out', detail:'See more of the map', icon:Minus, run:()=>galaxy.current?.zoom(1/1.32)},
    {name:'Previous view', detail:'Return to the last camera position', icon:ArrowLeft, run:()=>galaxy.current?.back()},
  ]
  const displayed = selection === null ? null : records[selection]
  if (baseline) return <canvas ref={canvas} aria-label="Cineverse overview with the matched archive" />
  return <MotionConfig reducedMotion="user">
    <div className={materialReview?'material-review matte--'+finish:''} data-opaque={opaque}>
    {materialReview && <aside className="material-switch matte" aria-label="Material review controls">
      <label>Matte glass finish <select value={finish} onChange={event=>setFinish(event.target.value)}><option value="frosted">Matte frosted glass</option><option value="smoked">Smoked translucent glass</option><option value="satin">Satin optical glass</option></select></label>
      <label><input type="checkbox" checked={opaque} onChange={event=>setOpaque(event.target.checked)}/> Opaque surfaces</label>
    </aside>}
    {!specimen && <canvas ref={canvas} onPointerDown={closeSearch} aria-label="Fictional dream map" />}
    <header className={'controls chrome'+(rough?' early':'')}>
      <nav aria-label="Archive navigation" className="identity">
        <a href={specimen?'?specimen':`?size=${count}`} aria-label="ONEIR Explore" aria-current="page">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M1 12Q12 -3 23 12Q12 27 1 12Z"/><circle cx="12" cy="12" r="4.6"/><path fill="currentColor" stroke="none" d="M12 7.4a4.6 4.6 0 1 0 4.6 4.6A4.6 4.6 0 0 1 12 7.4"/></svg>
          <strong>ONEIR</strong>
        </a>
      </nav>
      <div className="search-slot" onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))showSearch(false)}}>
        <form className="search-pill matte" onSubmit={event=>{
          event.preventDefault()
          if(suggestions.length)pick(suggestions[0])
        }}>
          <Search aria-hidden="true" size={20}/>
          <input ref={search} aria-label="Search dreams" value={query} placeholder="Search dreams…"
            onFocus={()=>showSearch(true)} onChange={event=>setQuery(event.target.value)}
            onKeyDown={event=>{if(event.key==='Escape')closeSearch()}} />
          {query && <button type="button" className="icon" aria-label="Clear search" onClick={()=>{setQuery('');search.current?.focus()}}><X size={16}/></button>}
        </form>
        {searchOpen && <section className="surface search-panel matte" aria-label="Dream matches">
          <h2>{query ? 'Dream matches' : 'From the archive'}</h2>
          {suggestions.length ? suggestions.map(i => <button className="result" key={i} onClick={()=>pick(i)}>
            <span>{records[i].title}</span><small>{records[i].date}</small>
          </button>) : <p>No matching dreams</p>}
        </section>}
      </div>
      <div className="end-controls">
      <MorphingDialog>
        <MorphingDialogTrigger className="pill matte" triggerRef={recordButton}><Feather size={18} aria-hidden="true"/> <span>Record</span></MorphingDialogTrigger>
        <MorphingDialogContainer><MorphingDialogContent className="surface record-dialog matte">
          <MorphingDialogTitle>Record a dream</MorphingDialogTitle>
          <form onSubmit={event=>{event.preventDefault();setDraftSaved(true)}}>
            <label>Title<input name="title" autoComplete="off" onChange={()=>setDraftSaved(false)} /></label>
            <label>Dream<textarea name="dream" required onChange={()=>setDraftSaved(false)} /></label>
            <button type="submit" className="pill">Save demo draft</button>
            {draftSaved && <p role="status">Draft kept in this preview until you close it.</p>}
          </form>
          <MorphingDialogClose className="icon" onClick={()=>setDraftSaved(false)}/>
        </MorphingDialogContent></MorphingDialogContainer>
      </MorphingDialog>
      <MorphingPopover open={menu} onOpenChange={showMenu} className="tools" transition={reducedMotion ? {duration:0} : undefined}>
        <MorphingPopoverTrigger ref={menuButton} className="pill matte" aria-label="Map controls"><SlidersHorizontal size={18}/> <span>Map controls</span></MorphingPopoverTrigger>
        <MorphingPopoverContent className="surface menu-panel matte" aria-label="Camera controls">
          {tools.map(({name,detail,icon:Icon,run}) => <button className="tool-row" key={name} onClick={()=>{
            run(); showMenu(false); menuButton.current?.focus()
          }}><i><Icon aria-hidden="true" size={18}/></i><span>{name}<small>{detail}</small></span></button>)}
          <nav aria-label="Fictional archive size" className="archive-size">
            {[30,1000].map(size => <a href={`?size=${size}${verify?'&verify':''}`} key={size} aria-current={count===size?'page':undefined}>{size.toLocaleString('en-US')} dreams</a>)}
          </nav>
        </MorphingPopoverContent>
      </MorphingPopover>
      </div>
    </header>
    {displayed && <aside className="surface selected matte">
      <button className="icon" aria-label="Close selected dream" onClick={()=>{select(null);galaxy.current?.setSelection(-1)}}><X size={18}/></button>
      <h2>{displayed.title}</h2><small>{displayed.date}</small>
      <p>{displayed.text}</p>
    </aside>}
    </div>
  </MotionConfig>
}
document.documentElement.classList.add('dark')
createRoot(document.getElementById('root')!).render(<Study/>)
