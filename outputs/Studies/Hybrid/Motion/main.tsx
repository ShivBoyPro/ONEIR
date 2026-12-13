import {createRoot} from 'react-dom/client'
import {useState,useLayoutEffect,useRef} from 'react'
import {Galaxy} from './cine/galaxy'
import {addPlane} from './plane'
import fields from '../Explore/cineverse/fields.json'
import fiction from '../../public/fiction'
import extended from '../../public/extended'
import {nearest,split} from '../../public/graph'
import {AppleStyleDock} from './demos/apple-style-dock'
import ToolbarExpandable from './components/core/toolbar-expandable'
import ToolbarDynamic from './components/core/toolbar-dynamic'
import {SegmentedControl} from './demos/segmented-control'
import {MorphingPopoverTextarea} from './demos/morphing-popover-textarea'
import {MorphingDialogBasicTwo} from './demos/morphing-dialog-basic-2'
import {TabsTransitionPanel} from './demos/transition-panel-tabs'
import {AppleStyleDock as dock} from './original/apple-style-dock'
import tools from './original/toolbar-expandable'
import search from './original/toolbar-dynamic'
import {SegmentedControl as archive} from './original/segmented-control'
import {MorphingPopoverTextarea as note} from './original/morphing-popover-textarea'
import {MorphingDialogBasicTwo as reader} from './original/morphing-dialog-basic-2'
import {TabsTransitionPanel as related} from './original/transition-panel-tabs'
import {ProgressiveBlurBasic as blur} from './original/progressive-blur-basic'

const query=new URLSearchParams(location.search)
const Demo=({dock,tools,search,archive,note,reader,related,blur})[query.get('demo')]
const size=['30','100','300','1000'].includes(query.get('size'))?query.get('size'):'1000'
const field=fields[size]
const rows=[...fiction,...extended].filter(d=>Object.hasOwn(field.points,d.id))
const appearance=[]
const points=rows.map(d=>{
  const [category,cluster,x3,y3,z3,...star]=field.points[d.id]
  appearance.push(...star)
  return {...d,category:category||'Unclassified',cluster,x3,y3,z3,keywords:split(d.themes),similar:[]}
})
const preview='group flex min-h-[350px] w-full items-center justify-center rounded-md'
const noop=()=>{}
function Explore(){
  const canvas=useRef(null),map=useRef(null)
  const [mode,show]=useState('dock'),[index,select]=useState(0),[image,cover]=useState('')
  const [notes,write]=useState({}),[links,list]=useState([])
  const record=rows[index]
  function relatedTo(i){
    return nearest(rows[i],rows).filter(n=>n.manual||n.score>.09).slice(0,3)
  }
  function focus(i){
    const ids=relatedTo(i).map(n=>rows.indexOf(n.x))
    points[i].similar=ids
    map.current.setSelection(i,-1,i,ids)
    map.current.focusFilm(i)
    select(i)
  }
  function read(i){
    select(i)
    map.current.render()
    const c=canvas.current,s=Math.min(c.width,c.height),tile=document.createElement('canvas')
    tile.width=tile.height=s
    tile.getContext('2d').drawImage(c,(c.width-s)/2,(c.height-s)/2,s,s,0,0,s,s)
    cover(tile.toDataURL())
    show('reader')
  }
  function close(){
    map.current.setVisible(rows.map(()=>true))
    show('dock')
  }
  useLayoutEffect(()=>{
    const g=map.current=new Galaxy(canvas.current,{
      compact:()=>innerWidth<760,viewport:()=>({left:0,right:innerWidth,top:0,bottom:innerHeight}),
      onZoom:noop,onHistory:noop,onHover:noop,onIntent:noop,onSelect:i=>{focus(i);read(i)}
    })
    g.load({points,meta:{cameraView:{target:[0,0,0],direction:[.08,.035,1]}},
      stellarField:{appearance:new Float32Array(appearance),config:field.config}})
    addPlane(g)
    g.resize()
    window.addEventListener('resize',()=>g.resize())
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!document.querySelector('[role=dialog]'))close()
    })
  },[])
  const actions=[()=>map.current.fit(),()=>show('tools'),()=>show('archive'),()=>show('search'),
    ()=>{const items=relatedTo(index);if(items.length){list(items);show('related')}else read(index)},
    ()=>show('note'),()=>read(index)]
  return <>
    <canvas className="fixed inset-0" ref={canvas} onPointerDown={()=>{if(mode!=="dock")close()}}/>
    <div className={'controls fixed inset-0 pointer-events-none [&>*]:pointer-events-auto '+preview}>
      {mode==='dock'&&<AppleStyleDock action={i=>actions[i]()}/>}
      {mode==='tools'&&<ToolbarExpandable actions={[()=>map.current.zoom(1.32),()=>map.current.zoom(1/1.32),()=>map.current.back(),actions[0]]}/>}
      {mode==='archive'&&<SegmentedControl size={size} choose={v=>{if(v&&v!==size)setTimeout(()=>location.search='?size='+v,200)}}/>}
      {mode==='search'&&<ToolbarDynamic back={close} search={(value,submit)=>{
        const matches=rows.map(d=>[d.title,d.text,d.people,d.places,d.themes,d.date].join(' ').toLowerCase().includes(value.toLowerCase()))
        map.current.setVisible(matches)
        const i=matches.indexOf(true)
        if(submit&&i>=0){close();focus(i);read(i)}
      }}/>}
      {mode==='related'&&<TabsTransitionPanel ITEMS={links.map(({x,shared},n)=>({title:String(n+1),subtitle:x.title,content:shared.slice(0,3).join(' · ')||x.text.slice(0,60)}))} visit={n=>focus(rows.indexOf(links[n].x))}/>}
      {mode==='note'&&<MorphingPopoverTextarea key={notes[record.id]} initial={notes[record.id]||''} save={text=>write({...notes,[record.id]:text})}/>}
      {mode==='reader'&&<MorphingDialogBasicTwo record={record} image={image} note={notes[record.id]}/>}
    </div>
  </>
}
document.documentElement.classList.add('dark')
createRoot(document.getElementById('root')).render(Demo?<div className={'fixed inset-0 '+preview}><Demo/></div>:<Explore/>)
