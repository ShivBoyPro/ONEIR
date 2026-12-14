import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: {width: 1470, height: 850}, deviceScaleFactor: 2, colorScheme: 'dark' })
  const readings = {}
  for (const [name, path] of [['explore','/explore'],['shop','/shop'],['following','/following']]) {
    await page.goto('https://www.cosmos.so'+path, {waitUntil:'domcontentloaded',timeout:25000})
    await page.waitForTimeout(1800)
    await page.screenshot({path:`../design-references/cosmos/captures/live-${name}.png`})
    readings[name] = await page.evaluate(() => {
      const props = ['fontFamily','fontWeight','fontSize','lineHeight','letterSpacing','color','backgroundColor','borderColor','borderRadius','padding','transitionDuration','transitionTimingFunction']
      const describe = el => {
        const cs = getComputedStyle(el), {width,height,x,y} = el.getBoundingClientRect()
        return { tag:el.tagName,text:(el.innerText||el.placeholder||el.getAttribute('aria-label')||'').slice(0,80),width,height,x,y,...Object.fromEntries(props.map(k=>[k,cs[k]])) }
      }
      return {url:location.href,title:document.title,fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),
        elements:[document.body,...Array.from(document.querySelectorAll('header,nav,h1,h2,input,button,[role=tab]')).filter(el=>el.getBoundingClientRect().width>0).slice(0,35)].map(describe)}
    })
    if(name==='explore'){
      const input=page.locator('input:visible').first()
      if(await input.count()){
        await input.hover()
        await page.screenshot({path:'../design-references/cosmos/captures/live-search-hover.png'})
        await input.click({timeout:3500}).catch(()=>{})
        await page.waitForTimeout(650)
        await page.screenshot({path:'../design-references/cosmos/captures/live-search.png'})
        readings.search=(await page.locator('body').innerText()).slice(0,1600)
      }
    }
  }
  await writeFile('../design-references/cosmos/captures/computed.json',JSON.stringify(readings,null,2))
} finally { await browser.close() }
