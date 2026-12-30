import {test,expect} from '@playwright/test'
import {fileURLToPath} from 'node:url'

async function showcase(page,width,height){
  await page.setViewportSize({width,height})
  await page.route('**/demo/*',route=>{
    const file=new URL(route.request().url()).pathname.split('/').pop()
    return route.fulfill({path:fileURLToPath(new URL(`../../site-demo/${file}`,import.meta.url))})
  })
  await page.goto('/demo/index.html')
  await expect(page.locator('#loading')).toBeHidden()
  await expect(page.locator('#error')).toBeHidden()
}

for(const width of [470,1080]){
  test(`Customers dialog at ${width}px`,async ({page})=>{
    await showcase(page,width,790)
    async function click(name){
      const button=page.getByRole('button',{name,exact:true})
      await expect(button).toBeVisible()
      const {x,y,width,height}=await button.boundingBox()
      await page.mouse.click(x+width/2,y+height/2)
    }
    await click('Customers')
    await click('+ Company')
    const field=page.getByRole('textbox',{name:/Company/})
    await field.click()
    await page.keyboard.type('Preview Co')
    await expect(field).toHaveValue('Preview Co')
    await page.keyboard.press('Escape')
    await expect(field).toBeHidden()
    await click('+ Company')
    await field.click()
    await field.fill('Preview Co')
    await click('Add company')
    await expect(field).toBeHidden()
    await expect(page.locator('#error')).toBeHidden()
  })
}

for(const width of [390,1280]){
  test(`showcase at ${width}px`,async ({page})=>{
    await showcase(page,width,900)
    const card=name=>page.getByRole('button',{name,exact:true}).boundingBox()
    const title=await card('Product roadmap')
    const upper=await card('Revenue lab')
    const lower=await card('Budget sheet')

    // Read the composited screenshot: the aurora canvas alone can pass even
    // when another layer hides the fog. Sample the gap between Finance rows.
    const png=await page.screenshot({scale:'css'})
    const {warmth,lines}=await page.evaluate(async ({image,title,upper,lower})=>{
      const img=new Image()
      img.src=`data:image/png;base64,${image}`
      await img.decode()
      const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d')
      ctx.drawImage(img,0,0)
      const y=(upper.y+upper.height+lower.y)/2
      const gap=ctx.getImageData(upper.x+upper.width/2-20,y-1,40,3).data
      let warmth=0
      for(let i=0;i<gap.length;i+=4) warmth+=gap[i]-gap[i+2]

      // Count runs of rows containing white glyphs inside the glass rim.
      const text=ctx.getImageData(title.x+6,title.y+4,title.width-12,title.height-8)
      let lines=0,previous=false
      for(let row=0;row<text.height;row++){
        const start=row*text.width*4
        const ink=text.data.subarray(start,start+text.width*4).some((v,i)=>i%4===0 && v>160)
        if(ink && !previous) lines++
        previous=ink
      }
      return {warmth:warmth/(gap.length/4),lines}
    },{image:png.toString('base64'),title,upper,lower})
    expect(warmth).toBeGreaterThan(10)
    expect(lines).toBe(width===390 ? 2 : 1)
    await expect(page).toHaveScreenshot(`brand-${width}.png`,{
      clip:{x:12,y:8,width:90,height:36},maxDiffPixelRatio:0.015
    })
  })
}
