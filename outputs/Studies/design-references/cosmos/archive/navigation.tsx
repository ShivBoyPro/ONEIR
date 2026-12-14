import {createRoot} from 'react-dom/client'
import {flushSync} from 'react-dom'
import {MotionConfig} from 'motion/react'
import {AnimatedBackground} from '../../../Hybrid/Motion/components/core/animated-background'

const roots = new WeakMap<HTMLElement,ReturnType<typeof createRoot>>()
export function renderNavigation(host:HTMLElement, pages:Record<string,string>, page:string) {
  let root=roots.get(host)
  if(!root){root=createRoot(host);roots.set(host,root)}
  const selection = page in pages ? page : ''
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  flushSync(()=>root.render(<MotionConfig reducedMotion="user">
    <AnimatedBackground defaultValue={selection} className="nav-selection"
      transition={{duration:reduced?0:.2,ease:'easeInOut'}}>
      {Object.entries(pages).map(([id,label])=>
        <button type="button" data-id={id} data-a={id} aria-current={page===id?'page':undefined}>{label}</button>)}
    </AnimatedBackground>
  </MotionConfig>))
}
