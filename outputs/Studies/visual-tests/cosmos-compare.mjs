import { chromium } from 'playwright'

const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']})
const base = 'http://127.0.0.1:4761/design-references/cosmos/'
try {
  const desktop = await browser.newPage({viewport:{width:1470,height:815},deviceScaleFactor:2})
  desktop.on('pageerror', error => {throw error})
  const path = '../design-references/cosmos/captures/'
  for (const version of [1,2]) {
    await desktop.goto(base+'?specimen&version='+version)
    await desktop.evaluate(()=>document.fonts.ready)
    await desktop.getByRole('region',{name:'Dream matches'}).waitFor()
    await desktop.screenshot({path:path+'specimen-v'+version+'.png'})
  }
  await desktop.getByRole('button',{name:'Map controls'}).click()
  await desktop.getByRole('dialog',{name:'Camera controls'}).waitFor()
  await desktop.waitForTimeout(500)
  await desktop.screenshot({path:path+'specimen-menu.png'})
  for(const [name,width,height,touch] of [['desktop',1470,815,false],['tablet',768,1024,true],['mobile',390,844,true]]){
    const page = await browser.newPage({viewport:{width,height},deviceScaleFactor:2,hasTouch:touch})
    page.on('pageerror', error => {throw error})
    await page.goto(base)
    await page.getByRole('textbox',{name:'Search dreams'}).waitFor()
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(650)
    await page.screenshot({path:path+name+'-explore.png'})
    const input = page.getByRole('textbox',{name:'Search dreams'})
    if(touch) await input.tap()
    else await input.press('Tab')
    await input.fill('Breakfast for seventeen')
    await page.getByRole('button',{name:/Breakfast for seventeen/}).waitFor()
    await page.screenshot({path:path+name+'-search.png'})
    await input.press('Enter')
    await page.getByRole('heading',{name:'Breakfast for seventeen'}).waitFor()
    await page.getByRole('button',{name:'Close selected dream'}).click()
    const controls = page.getByRole('button',{name:'Map controls'})
    if(touch) await controls.tap()
    else await controls.press('Enter')
    await page.getByRole('dialog',{name:'Camera controls'}).waitFor()
    await page.waitForTimeout(500)
    await page.screenshot({path:path+name+'-menu.png'})
    await page.getByRole('button',{name:/Zoom in/}).click()
    await page.getByRole('dialog',{name:'Camera controls'}).waitFor({state:'hidden'})
    await page.close()
  }
} finally {await browser.close()}
