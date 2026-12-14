import {field as originalTimeline} from '../../../public/field.js'
import {split, concepts} from '../../../public/graph.js'
import fields from '../../../Hybrid/Explore/cineverse/fields.json'
import {addPlane} from '../../../Hybrid/Motion/plane.js'
import {ArchiveGalaxy} from '../framing.js'

export function field({canvas,overlay,records,prefs,title,related,pick,review}) {
  const count = Number(location.hash.match(/\d+/)?.[0]) || 30
  const fixture = fields[count] || fields[30]
  const indices = new Map(records.map((d,i)=>[d.id,i]))
  const raw = fixture.points
  // Existing edited layout coordinates are honored. Only new records use the original
  // archive placement multiplied into Cineverse world units around a related anchor.
  const points = records.map(d=>{
    const known = raw[d.id]
    const anchor = related(d).find(({x})=>raw[x.id])?.x
    let xyz = known?.slice(2,5)
    if (!xyz || prefs.layout) {
      const base = prefs.layout ? [0,0,0] : raw[anchor?.id]?.slice(2,5) || [0,0,0]
      const origin = prefs.layout ? [0,0,0] : anchor?.xyz || [0,0,0]
      xyz = base.map((value,i)=>value+((d.xyz?.[i] || 0)-(origin[i] || 0))*16)
    }
    return {id:d.id,title:title(d),category:known?.[0] || concepts(d)[0] || 'Unclassified',
      x3:xyz[0],y3:xyz[1],z3:xyz[2],keywords:split(d.themes),similar:[]}
  })
  const appearance = new Float32Array(records.flatMap(d=>raw[d.id]?.slice(5) || [1.2,.55,0,0]))
  const timelineCanvas = document.createElement('canvas')
  timelineCanvas.hidden = true
  canvas.after(timelineCanvas)
  overlay.hidden = true
  let timeline
  let timelineOn = false
  let selection
  let subset = records
  const header = document.querySelector('header')
  const measureHeader = () => document.documentElement.style.setProperty('--masthead-bottom',header.getBoundingClientRect().bottom+'px')
  measureHeader()
  const galaxy = new ArchiveGalaxy(canvas,{
    compact:()=>innerWidth<760,
    viewport:()=>{
      const top = (document.querySelector('header').getBoundingClientRect().bottom || 0)+12
      const reader = document.querySelector('#reader:not([hidden]):not([inert])')?.getBoundingClientRect()
      const bottom = Math.max(top+80, Math.min(innerHeight-56,innerWidth<760&&reader?reader.top-14:innerHeight))
      const margin = innerWidth<760?16:36
      return {top,bottom,left:reader&&innerWidth>=760?reader.right+16:margin,right:innerWidth-margin}
    },
    onSelect:i=>pick(records[i]),
    onHistory:n=>{const el=document.querySelector('#previous'); if(el) el.hidden=!n},
    onHover:()=>{},onIntent:()=>{},
    onZoom:()=>{
      canvas.dataset.ready='true'
      if (new URLSearchParams(location.search).has('verify')) {
        document.dispatchEvent(new CustomEvent('archive-frame',{detail:galaxy}))
      }
    },
  })
  galaxy.labelMode = 'archive'
  galaxy.driftEnabled=false
  galaxy.renderer.setClearColor(getComputedStyle(document.documentElement).getPropertyValue('--spatial').trim())
  galaxy.load({points,meta:{},stellarField:{appearance,config:{...fixture.config,pointSize:count<100?1.5:1.3,brightness:count<100?1.65:1.45}}})
  const previousObjects = new Set(galaxy.scene.children)
  addPlane(galaxy)
  const [plane,axis] = galaxy.scene.children.filter(object=>!previousObjects.has(object))
  plane.visible=prefs.plane!=='Off'
  axis.visible=prefs.axes!=='Off'
  if (prefs.opacity != null) plane.material.uniforms.opacityScale.value=Number(prefs.opacity)/6
  const resize = ()=>{measureHeader();galaxy.resize()}
  window.addEventListener('resize',resize)
  galaxy.render()
  document.fonts.ready.then(()=>{if(canvas.isConnected)galaxy.request()})
  canvas.tabIndex=0
  canvas.setAttribute('aria-label','Dream map. Left and right arrows select dreams. Plus and minus zoom.')
  canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}))
  canvas.addEventListener('keydown',event=>{
    if (['+','-'].includes(event.key)) {event.preventDefault();galaxy.zoom(event.key==='+'?1.35:.74)}
    if (['ArrowLeft','ArrowRight','[',']'].includes(event.key) && subset.length) {
      event.preventDefault()
      const step = ['ArrowRight',']'].includes(event.key)?1:-1
      const index = subset.indexOf(selection)
      pick(subset[(Math.max(-1,index)+step+subset.length)%subset.length])
    }
  })
  const showTimeline = () => {
    if (!timeline) {
      timeline = originalTimeline({canvas:timelineCanvas,overlay,records,prefs,title,related,pick,review})
      timeline.toggle()
    }
    timeline.filter(subset)
    if(selection) timeline.select(selection)
  }
  return {
    zoom(f){if(timelineOn)timeline.zoom(f);else galaxy.zoom(f)},
    back(){if(timelineOn)timeline.back();else galaxy.back()},
    select(d){
      selection=d
      if(timelineOn){timeline.select(d);return}
      const index=indices.get(d.id)
      const neighbors=related(d).map(({x})=>indices.get(x.id)).filter(i=>i!==undefined)
      points[index].similar=neighbors
      galaxy.setSelection(index,-1,index,neighbors)
      galaxy.focusFilm(index)
    },
    close(){selection=null;if(timelineOn)timeline.close();else {galaxy.setSelection(-1);galaxy.fit()}},
    preview(d){if(!timelineOn && !selection) galaxy.previewFilm(indices.get(d.id))},
    cancelPreview(){if(!timelineOn && galaxy.previewIndex>=0 && !selection){galaxy.previewIndex=-1;galaxy.setSelection(-1);galaxy.fit()}},
    highlight(ds){if(timelineOn)timeline.highlight(ds);else if(!selection) galaxy.setVisible(records.map(d=>!ds.length?subset.includes(d):ds.includes(d)))},
    filter(ds){subset=ds;galaxy.setVisible(records.map(d=>ds.includes(d)));timeline?.filter(ds)},
    fit(){if(timelineOn)timeline.fit();else galaxy.fit()},
    toggle(){
      timelineOn=!timelineOn
      if(timelineOn) {
        overlay.hidden=false;timelineCanvas.hidden=false
        showTimeline()
        canvas.classList.add('space-concealed')
        galaxy.labelLayer.hidden=true
      } else {
        overlay.hidden=true;timelineCanvas.hidden=true
        canvas.classList.remove('space-concealed')
        galaxy.labelLayer.hidden=false
        if(selection) this.select(selection);else galaxy.fit()
      }
      return timelineOn
    },
    dispose(){
      timeline?.dispose()
      window.removeEventListener('resize',resize)
      clearInterval(galaxy.driftTimer)
      clearTimeout(galaxy.hoverTimer)
      clearTimeout(galaxy.touchLabelTimer)
      for(const frame of [galaxy.frame,galaxy.animation,galaxy.hoverFrame,galaxy.wheelFrame])cancelAnimationFrame(frame)
      galaxy.controls.dispose()
      galaxy.scene.traverse(node=>{node.geometry?.dispose();node.material?.dispose()})
      galaxy.renderer.dispose()
      galaxy.labelLayer.remove()
    },
  }
}
