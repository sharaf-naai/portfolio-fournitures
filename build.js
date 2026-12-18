import sharp from 'sharp'
import { build, preview } from 'vite'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

await build()
if (process.argv.includes('--screenshots')) {
  await mkdir('screenshots',{recursive:true})
  const server = await preview()
  try {
    const browser = await chromium.launch({channel:'chrome'})
    try {
      await check(browser,server.resolvedUrls.local[0])
    } finally { await browser.close() }
  } finally { await server.close() }
}

async function check(browser,url) {
  const errors = []
  for(const [width,height] of [[1440,900],[390,844],[1024,768],[320,700]]) {
    const p = await browser.newPage({viewport:{width,height}})
    p.setDefaultTimeout(4000)
    p.on('pageerror',error=>errors.push(error.message))
    p.on('console',msg=>{if(msg.type()==='error') errors.push(msg.text())})
    p.on('requestfailed',r=>errors.push(r.url()))
    await p.goto(url)
    await p.evaluate(()=>document.fonts.ready)
    const snap = async name => {
      await p.evaluate(()=>Promise.all([...document.images].filter(i=>i.complete).map(i=>i.decode())))
      await p.screenshot({path:`screenshots/${width}-${name}.png`,fullPage:name==='full'})
    }
    await snap('home')
    await p.evaluate(()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()})))
    await snap('full')
    assert.equal(await p.evaluate(()=>document.body.scrollWidth),width)
    assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('hero-')).length),1)
    await p.click('.sofa')
    await snap('product')
    await p.click('#add')
    await p.waitForSelector('.bag')
    await snap('bag')
    await exercise(p,url,width)
    await p.evaluate(async()=>{
      const names=['hero-tall','hero-wide','orme-detail','rooms/living','rooms/bedroom','rooms/dining',...Array.from(document.querySelectorAll('.grid img'),i=>i.src.split('/images/')[1].split('.')[0])]
      if(new Set(names).size!==12) throw Error('Missing master')
      for(const name of names){
        const img=new Image()
        img.src='/images/'+name+'.webp'
        await img.decode()
      }
    })
    await contrast(p,width)
    await p.close()
    console.log('Passed',width)
  }
  // At 200% a 1440 × 900 display has a 720 × 450 CSS viewport.
  const zoom = await browser.newPage({viewport:{width:720,height:450},deviceScaleFactor:2,hasTouch:true})
  await zoom.goto(url)
  await zoom.evaluate(()=>document.fonts.ready)
  await zoom.screenshot({path:'screenshots/1440-zoom.png'})
  assert.equal(await zoom.evaluate(()=>document.body.scrollWidth),720)
  await zoom.tap('.sofa')
  await zoom.tap('#add')
  await zoom.tap('.remove')
  await zoom.tap('[data-close]')
  await zoom.close()
  assert.deepEqual(errors,[])
}

async function exercise(p,url,width) {
  const click = selector=>p.click(selector)
  const escape = ()=>p.keyboard.press('Escape')
  const expectText = async (selector,text)=>assert.equal(await p.textContent(selector),text)
  await click('.counter [data-step="1"]')
  await p.reload()
  await click('header [data-open=bag]')
  await expectText('.total strong','$9,700')
  await click('[data-step="-1"]')
  await click('.remove')
  await click('dialog .primary')
  await expectText('#collection','The collection')
  await click('header .logo')
  await click('.intro a')
  for(const room of ['Living','Dining','Bedroom','All']){
    await click(`[data-filter="${room}"]`)
    assert.equal(await p.locator('article').count(),room==='All'?6:2)
  }
  await p.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await p.locator('.crop img').first().evaluate(el=>getComputedStyle(el).transitionDuration),'0s')
  for(const link of ['rooms','materials','collection']){
    if(width<760) await click('[data-open=menu]')
    await click((width<760?'.menu':'header')+' [href="#'+link+'"]')
    await p.waitForURL('**/#'+link)
    if(link==='rooms' && width<760) {
      await click('[aria-label="Next room"]')
      await click('[aria-label="Previous room"]')
    }
    if(link==='materials'){
      await click('.study a')
      await expectText('#title','Orme Lounge Chair')
      await escape()
      await p.waitForSelector('dialog',{state:'hidden'})
    }
  }
  for(const region of ['footer','.portraits']){
    for(const room of ['Living','Dining','Bedroom']){
      await click(region+' [data-room="'+room+'"]')
      await expectText('[aria-pressed=true]',room)
      assert.equal(await p.evaluate(()=>document.activeElement.tagName),'H2')
    }
  }
  await click('article:first-child a')
  await p.goBack()
  await expectText('[aria-pressed=true]','Bedroom')
  await click('.rooms .line')
  for(const id of ['serein','orme','lune','rive','voile','nuit']){
    await click('article [href="?piece='+id+'"]')
    await p.waitForSelector('.product')
    await click('[data-close]')
    await p.waitForSelector('dialog',{state:'hidden'})
  }
  await click('footer [href="#collection"]')
  await click('footer [data-open=bag]')
  await escape()
  await click('footer .logo')
  await click('footer > a:last-child')
  await click('[data-open=search]')
  await p.fill('input','zzzzz')
  await p.waitForSelector('text=No pieces found.',{state:'visible'})
  await click('#clear')
  for(const term of ['BOUCLÉ','Living','serein']){
    await p.fill('input',term)
    assert.equal(await p.locator('#results a').count(),term==='Living'?2:1)
  }
  await p.keyboard.press('Tab')
  assert.ok(await p.locator('#clear:focus-visible').count())
  await click('#results a')
  await click('[data-step="1"]')
  await click('#add')
  await p.waitForSelector('.bag')
  await escape()
  await p.goto(url+'?piece=orme')
  await expectText('#title','Orme Lounge Chair')
  await click('#add')
  await expectText('.total strong','$11,350')
  await click('[data-open=review]')
  await click('dialog [data-open=bag]')
  await click('[data-open=review]')
  await click('#complete')
  await expectText('.done .total strong','$11,350')
  await expectText('header [data-count]','0')
  await escape()
  await p.evaluate(()=>localStorage.setItem('vesper','invalid'))
  await p.reload()
  await expectText('header [data-count]','0')
}

async function contrast(p,width){
  await p.goto(p.url().split('?')[0])
  await p.evaluate(()=>scrollTo(0,0))
  await p.evaluate(()=>document.fonts.ready)
  await p.waitForTimeout(400)
  assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('button,a')].filter(el=>el.offsetWidth && (el.offsetWidth<44 || el.offsetHeight<44)).map(el=>el.outerHTML.slice(0,65))),[])
  for(const selectors of [['header .logo','header nav a','header [data-open=bag]','header [data-open=search]','.hero .label','h1','.sofa'],['.study .label','.study h2','.study p','.study a']]){
    if(selectors.length===4) {
      await p.locator('.study').scrollIntoViewIfNeeded()
      await p.waitForTimeout(400)
    }
    const rects=await p.evaluate(ss=>ss.flatMap(s=>Array.from(document.querySelectorAll(s),el=>{
      const r=el.getBoundingClientRect()
      el.style.visibility='hidden'
      return [s,r.left,r.top,r.right,r.bottom]
    })),selectors)
    const {data,info}=await sharp(await p.screenshot()).removeAlpha().raw().toBuffer({resolveWithObject:true})
    const lin=n=>n<=10?n/3294.6:((n/255+.055)/1.055)**2.4
    for(const [name,l,t,r,b] of rects){
      let max=0
      for(let y=Math.max(0,Math.ceil(t));y<Math.min(info.height,b);y++)for(let x=Math.ceil(l);x<r;x++){
        const i=(y*info.width+x)*3
        max=Math.max(max,.2126*lin(data[i])+.7152*lin(data[i+1])+.0722*lin(data[i+2]))
      }
      const ratio=(.2126*lin(246)+.7152*lin(240)+.0722*lin(230)+.05)/(max+.05)
      assert.ok(ratio>=4.5, `${width} ${name} contrast ${ratio}`)
    }
  }
}
