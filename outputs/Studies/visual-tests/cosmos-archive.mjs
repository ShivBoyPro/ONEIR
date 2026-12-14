import assert from 'node:assert/strict'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {chromium} from 'playwright'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const base='http://127.0.0.1:4761/design-references/cosmos/'
const dir='../design-references/cosmos/captures/complete'
await mkdir(dir,{recursive:true})
const results={}
try {
  for(const [device,width,height] of [['desktop',1440,900],['tablet',768,1024],['mobile',390,844]]) {
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,
      hasTouch:device!=='desktop',acceptDownloads:true,recordVideo:device==='desktop'?{dir,size:{width:1440,height:900}}:undefined})
    const p=await context.newPage()
    const video=p.video()
    p.setDefaultTimeout(6500)
    const errors=[]
    p.on('pageerror',error=>errors.push(error.message))
    p.on('dialog',dialog=>dialog.accept())
    await p.addInitScript(()=>document.addEventListener('archive-frame',({detail:g})=>{
      const v=g.viewport(),center=g.points.map(x=>g.project(x))
      window.currentArchive={count:g.points.length,
        clipped:center.filter(x=>x.x<v.left||x.x>v.right||x.y<v.top||x.y>v.bottom||x.z<-1||x.z>1).length}
    }))
    const btn=name=>p.getByRole('button',{name,exact:true}).first()
    const nav=name=>p.getByRole('navigation',{name:'Primary'}).getByRole('button',{name,exact:true})
    const act=async locator=>{if(device==='desktop')await locator.click();else await locator.tap()}
    const shot=async name=>{await p.waitForTimeout(230);await p.screenshot({path:`${dir}/${device}-${name}.png`})}
    const enter=async name=>act(nav(name))
    const download=async locator=>{const [file]=await Promise.all([p.waitForEvent('download'),act(locator)]);return file}
    const items=[]
    for(const size of [30,1000]){
      await p.goto(base+`archive/?verify#demo${size===30?'':size}`)
      await p.locator('canvas[data-ready=true]').waitFor()
      await p.waitForFunction(n=>window.currentArchive?.count===n,size)
      const frame=await p.evaluate(()=>window.currentArchive)
      assert.deepEqual(frame,{count:size,clipped:0})
      await shot(`explore-${size}`)
    }
    await act(btn('Switch fictional archive'))
    await shot('switch-archive')
    await act(btn('Demo archive · 30'))
    await p.waitForFunction(()=>window.currentArchive?.count===30)
    items.push('Explore fit at 30 and 1000; archive switching')

    await act(btn('Filters'))
    await p.getByRole('heading',{name:'Filter dreams'}).waitFor()
    await p.locator('dialog #q').fill('ocean')
    await shot('filters')
    await p.keyboard.press('Escape')
    await p.locator('dialog').waitFor({state:'hidden'})
    await act(btn('Filters'))
    await act(p.locator('dialog .primary'))
    await p.locator('dialog').waitFor({state:'hidden'})
    await act(btn('Fit map'))
    const search=p.locator('#query')
    await search.fill('Breakfast for seventeen')
    await p.locator('#matches button').first().waitFor()
    await shot('search')
    await search.press('Enter')
    await p.locator('#reader').waitFor()
    await shot('reader')
    await act(btn('Analysis & details'))
    await p.getByText('Recorded details',{exact:true}).waitFor()
    await shot('reader-analysis')
    await act(btn('Edit'))
    await p.getByRole('textbox',{name:'Title'}).waitFor()
    await shot('edit')
    await p.keyboard.press('Escape')
    await p.locator('canvas[data-ready=true]').waitFor()
    items.push('Filters; search; reader; analysis/history; edit')

    await enter('Timeline')
    await p.locator('#touch').waitFor()
    await shot('timeline')
    await enter('Journal')
    await p.getByRole('heading',{name:'Journal',exact:true}).waitFor()
    await shot('journal')
    await p.locator('#filters input[type=search]').fill('ocean')
    await p.locator('#filters select').selectOption({index:1})
    await enter('Dream index')
    await shot('dream-index')
    items.push('Timeline; Journal filter and sort; Dream index')

    await enter('Ask your dreams')
    await p.getByRole('textbox',{name:'Question'}).fill('When did I first dream about the ocean?')
    await act(btn('Ask'))
    await p.locator('#answer section').first().waitFor()
    await shot('ask')
    await enter('Connections')
    await act(btn('Places'))
    await p.locator('.entity summary').first().click()
    await shot('connections')
    await act(p.getByRole('button',{name:'See on map',exact:true}).first())
    await p.locator('canvas[data-ready=true]').waitFor()
    items.push('Ask answers; Connections tabs, disclosures and map drilldown')

    await enter('Insights')
    await act(btn('All time'))
    await p.locator('#issue .publication').waitFor()
    await p.locator('#issue details summary').first().click()
    await shot('insights')
    await act(btn('Save report'))
    await p.getByRole('heading',{name:'Reports',exact:true}).waitFor()
    await shot('reports')
    await act(p.locator('[data-a^="Issue:"]').first())
    await shot('report')
    const report=await download(btn('Export'))
    assert.match(report.suggestedFilename(),/\.md$/)
    items.push('Insights range and disclosure; saved report; report export')

    await enter('Settings')
    await shot('settings')
    const backup=await download(btn('Back up now'))
    const backupPath=dir+'/'+device+'-fictional-backup.json'
    await backup.saveAs(backupPath)
    const snapshot=JSON.parse(await readFile(backupPath,'utf8'))
    assert.equal(snapshot.state.dreams.length,30)
    for(const label of ['Full JSON','Markdown']) await download(btn(label))
    await act(btn('Recover from backup'))
    await shot('recovery')
    await p.locator('#recover input').setInputFiles(backupPath)
    await act(btn('Restore fictional archive'))
    await p.getByText('Fictional archive restored').waitFor()
    const appearance=p.locator('select[name=appearance]')
    await appearance.selectOption('Light')
    await act(btn('Save settings'))
    await p.locator('html[data-theme=light]').waitFor()
    await shot('settings-light')
    items.push('Settings appearance; backup download; JSON and Markdown exports; snapshot restore')

    await act(btn('Record a dream'))
    await p.getByRole('textbox',{name:'Title'}).fill('Studies verification')
    await p.getByRole('textbox',{name:'Dream',exact:true}).fill('I walked across a bridge over the ocean.')
    await shot('record')
    await act(btn('Save dream'))
    await p.locator('#reader h1').filter({hasText:'Studies verification'}).waitFor()
    await act(btn('Edit'))
    await p.getByRole('textbox',{name:'Title'}).fill('Studies verification revised')
    await act(btn('Save dream'))
    await p.locator('#reader h1').filter({hasText:'Studies verification revised'}).waitFor()
    for(let n=0;n<3;n++){
      await act(btn('Switch fictional archive'))
      await p.keyboard.press('Escape')
    }
    await p.locator('dialog').waitFor({state:'hidden'})
    items.push('Record; save; edit; reopen and interrupt archive dialog')
    assert.deepEqual(errors,[])
    results[device]=items
    await context.close()
    if(video)await video.saveAs(dir+'/interaction-walkthrough.webm')
  }

  const p=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2})
  const mouse=p.mouse
  const materialStates=['frosted','smoked','satin']
  await p.goto(base+'?material=smoked&size=1000')
  await p.locator('html[data-map-ready=true]').waitFor({state:'attached'})
  for(const name of materialStates){
    await p.getByLabel('Matte glass finish').selectOption(name)
    const button=p.getByRole('button',{name:'Map controls'})
    const shot=state=>p.screenshot({path:`${dir}/material-${name}-${state}.png`})
    await mouse.move(20,160)
    await shot('rest')
    await button.hover()
    await shot('hover')
    await mouse.down()
    await shot('press')
    await mouse.up()
    await p.getByRole('dialog',{name:'Camera controls'}).waitFor()
    await p.waitForTimeout(400)
    await shot('expanded')
    await p.keyboard.press('Escape')
    await p.getByRole('dialog',{name:'Camera controls'}).waitFor({state:'hidden'})
  }
  await p.getByLabel('Opaque surfaces').check()
  await p.screenshot({path:dir+'/material-opaque.png'})
  await writeFile(dir+'/results.json',JSON.stringify(results,null,2))
  console.log(results)
} finally {await browser.close()}
