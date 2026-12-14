import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const captures = '../design-references/cosmos/captures/camera'
await mkdir(captures,{recursive:true})
const base = 'http://127.0.0.1:4761/design-references/cosmos/'
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']})
const report = {}
try {
  for (const [device,width,height] of [['desktop',1470,815],['tablet',768,1024],['mobile',390,844]]) {
    const page = await browser.newPage({
      viewport:{width,height},deviceScaleFactor:2,hasTouch:device!=='desktop',reducedMotion:'reduce',
    })
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    await page.addInitScript(() => {
      document.addEventListener('archive-frame', ({detail: galaxy}) => {
        const points = galaxy.points.map(point=>galaxy.project(point))
        const min = axis=>Math.min(...points.map(p=>p[axis]))
        const max = axis=>Math.max(...points.map(p=>p[axis]))
        const screen = galaxy.canvas.getBoundingClientRect()
        const frame = {
          count:points.length, drawCount:galaxy.cloud.geometry.drawRange.count,
          viewport:galaxy.viewport(),
          left:min('x'),right:max('x'),top:min('y'),bottom:max('y'),
          near:min('z'),far:max('z'),
          target:galaxy.controls.target.toArray(), position:galaxy.camera.position.toArray(),
          labels:[...galaxy.labelLayer.querySelectorAll('button:not([hidden])')].length,
          canvas:[screen.width,screen.height],
        }
        window.firstArchiveFrame ??=frame
        window.latestArchiveFrame=frame
        window.archiveFrameCount=(window.archiveFrameCount||0)+1
      })
    })
    async function firstFrame(count) {
      await page.waitForFunction(n=>window.firstArchiveFrame?.count===n,count)
      return page.evaluate(()=>window.firstArchiveFrame)
    }
    function check(frame,count,w,h) {
      const {viewport:v}=frame
      assert.equal(frame.drawCount,count)
      assert.deepEqual(frame.canvas,[w,h])
      const margins=[frame.left-v.left,v.right-frame.right,frame.top-v.top,v.bottom-frame.bottom]
      assert.ok(margins.every(m=>m>=2),JSON.stringify(frame))
      assert.ok(frame.near>=-1&&frame.far<=1)
      assert.ok(Math.abs(margins[0]-margins[1])<1 && Math.abs(margins[2]-margins[3])<1,JSON.stringify(frame))
      assert.ok(frame.labels>0)
      return margins.map(m=>+m.toFixed(1))
    }

    for(const count of [30,1000]){
      const url=base+`?size=${count}&verify`
      await page.goto(url,{waitUntil:'domcontentloaded'})
      const first=await firstFrame(count)
      const margins=check(first,count,width,height)
      await page.screenshot({path:`${captures}/${device}-${count}-oneir.png`})
      await page.reload({waitUntil:'domcontentloaded'})
      const reload=await firstFrame(count)
      assert.deepEqual(reload.position,first.position)

      const menu=page.getByRole('button',{name:'Map controls'})
      await menu.click()
      await page.getByRole('button',{name:/Zoom in/}).click()
      await page.waitForFunction(position=>JSON.stringify(window.latestArchiveFrame.position)!==JSON.stringify(position),first.position)
      await menu.click()
      await page.getByRole('button',{name:/Fit all/}).click()
      await page.waitForFunction(({position,target})=>
        position.every((value,i)=>Math.abs(value-window.latestArchiveFrame.position[i])<1e-6) &&
        target.every((value,i)=>Math.abs(value-window.latestArchiveFrame.target[i])<1e-6),first)

      await page.setViewportSize({width:width-16,height:height+48})
      await page.waitForFunction(w=>window.latestArchiveFrame.canvas[0]===w,width-16)
      const resized=await page.evaluate(()=>window.latestArchiveFrame)
      check(resized,count,width-16,height+48)
      await page.setViewportSize({width,height})
      await page.waitForFunction(({position,target})=>
        position.every((value,i)=>Math.abs(value-window.latestArchiveFrame.position[i])<1e-6) &&
        target.every((value,i)=>Math.abs(value-window.latestArchiveFrame.target[i])<1e-6),first)
      await menu.click()
      const other=count===30?1000:30
      await page.getByRole('link',{name:other===30?'30 dreams':'1,000 dreams'}).click()
      check(await firstFrame(other),other,width,height)

      await page.goto(url+'&cineverse',{waitUntil:'domcontentloaded'})
      const cineverse=await firstFrame(count)
      await page.screenshot({path:`${captures}/${device}-${count}-cineverse.png`})
      report[`${device}-${count}`]={first,margins,reloadStable:true,resetStable:true,resized,switch:other,cineverse}
    }
    await page.goto(base+'?size=30',{waitUntil:'domcontentloaded'})
    await page.getByRole('button',{name:'Record a dream'}).press('Enter')
    await page.getByRole('textbox',{name:'Title'}).fill('Test dream')
    await page.getByRole('textbox',{name:'Dream',exact:true}).fill('Fictional test draft.')
    await page.getByRole('button',{name:'Save demo draft'}).click()
    await page.getByRole('status').waitFor()
    await page.screenshot({path:`${captures}/${device}-record.png`})
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({state:'hidden'})
    assert.deepEqual(errors,[])
    await page.close()
  }
  await writeFile(`${captures}/metrics.json`,JSON.stringify(report,null,2))
  console.log(Object.fromEntries(Object.entries(report).map(([key,data])=>[key,{margins:data.margins,labels:data.first.labels}])))
} finally {await browser.close()}
