import {test,expect} from '@playwright/test'

// Blood positions accessible controls over a canvas which owns pointer events.
async function activate(page,name,index) {
  const matches=page.locator('#surface').getByRole('button',{name})
  const target=index===undefined ? matches : matches.nth(index)
  await expect(target).toBeVisible()
  const position=await target.evaluate(b=>{
    const r=b.getBoundingClientRect(),s=b.closest('#surface').getBoundingClientRect()
    return {x:r.x-s.x+r.width/2,y:r.y-s.y+r.height/2}
  })
  await page.locator('#surface').click({position})
}

// Compare the actual Canvas 2D output. Allow small differences in font rasterization.
for (const [name,width,light] of [['controls',640,false],['billing',360,true],['directory',640,true],['onboarding',360,false],
  ['crm',720,true],['planner',720,false],['insights',720,true]]) {
  test(`${name} at ${width}px`,async ({page})=>{
    await page.setViewportSize({width,height:1100})
    await page.goto(`/assets/live/preview.html?recipe=${name}`)
    const surface=page.locator('#surface')
    await expect(surface.locator('#access button').first()).toBeAttached()
    if(light) await page.getByRole('button',{name:'Light',exact:true}).click()
    await expect(page.locator('#error')).toBeHidden()
    await expect(surface).toHaveScreenshot(`${name}.png`,{maxDiffPixelRatio:process.env.CI ? 0.015 : 0})
  })
}

test('glass follows responsive controls and repaints in light mode',async ({page})=>{
  await page.goto('/assets/live/preview.html?recipe=controls')
  const layer=page.locator('#aurora')
  await expect(layer).toBeVisible()
  for (const width of [1080,390]) {
    await page.setViewportSize({width,height:1080})
    await expect.poll(()=>layer.evaluate(c=>Math.abs(c.width-c.clientWidth))).toBeLessThan(2)
    const purple=await layer.evaluate(c=>{
      const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      return pixels.some((v,i)=>i%4===2 && v>145 && pixels[i-1]<100 && pixels[i-2]>60)
    })
    expect(purple).toBeTruthy()
  }
  await page.getByRole('button',{name:'Light',exact:true}).click()
  await expect(layer).toBeVisible()
  await expect.poll(()=>layer.evaluate(c=>{
    const [r,g,b]=c.getContext('2d').getImageData(0,0,1,1).data
    return r>160 && g>150 && b>220 && b>r && r>g
  })).toBe(true)
})

test('primary hover changes the purple fill and restores it on exit',async ({page})=>{
  await page.setViewportSize({width:1080,height:900})
  await page.goto('/assets/live/preview.html?recipe=controls')
  const surface=page.locator('#surface')
  const create=surface.getByRole('button',{name:'Create',exact:true})
  await expect(create).toBeVisible()
  await expect(surface).toHaveJSProperty('inert',false)
  for(const light of [false,true]){
    if(light) await page.getByRole('button',{name:'Light',exact:true}).click()
    await page.mouse.move(1,1)
    const {x,y,width,height}=await create.boundingBox()
    const green=()=>page.locator('#aurora').evaluate((canvas,{x,y})=>{
      const box=canvas.getBoundingClientRect()
      return canvas.getContext('2d').getImageData((x-box.x)*canvas.width/box.width,
        (y-box.y)*canvas.height/box.height,1,1).data[1]
    },{x:x+width/5,y:y+height/2})
    const resting=await green()
    await page.mouse.move(x+width/2,y+height/2)
    await expect.poll(async()=>((await green())-resting)*(light?-1:1)).toBeGreaterThan(8)
    await page.mouse.move(1,1)
    await expect.poll(green).toBe(resting)
  }
})

test('outline hover changes the glass rim and leaves the center clear',async ({page})=>{
  await page.setViewportSize({width:1080,height:900})
  await page.goto('/assets/live/preview.html?recipe=controls')
  const surface=page.locator('#surface')
  const cancel=surface.getByRole('button',{name:'Cancel',exact:true})
  await expect(cancel).toBeVisible()
  // The preview mounts its cached scene first, then replaces it when the
  // worker finishes. The surface ignores pointer events during that mount.
  await expect(surface).toHaveJSProperty('inert',false)
  for(const mode of ['Dark','Light']){
    if(mode==='Light') await page.getByRole('button',{name:'Light',exact:true}).click()
    await page.mouse.move(1,1)
    const {x,y,width,height}=await cancel.boundingBox()
    const sample=(top,h)=>page.screenshot({clip:{x:x+width/5,y:top,width:width/6,height:h}})
    const center=await sample(y+height/2-2,4)
    const edge=await sample(y,5)
    await page.mouse.move(x+width/2,y+height/2)
    await expect.poll(()=>sample(y,5)).not.toEqual(edge)
    expect(await sample(y+height/2-2,4)).toEqual(center)
    await page.mouse.move(1,1)
    await expect.poll(()=>sample(y,5)).toEqual(edge)
  }
})

test('toolbar hints, menus and notifications share a dismissible blur layer',async ({page})=>{
  await page.setViewportSize({width:390,height:790})
  await page.route('**/panel.html',route=>route.fulfill({contentType:'text/html',body:`
    <body style="margin:0"><div id="surface" data-height="790">
      <canvas id="back"></canvas><canvas id="labels"></canvas><div id="access"></div>
    </div><script type="module">
      import {start} from './host.js'
      await start({ready(load){
        const widgets=[{id:'Alpha',title:'Alpha',position:[0,0,0.5],preview:{text:'Alpha'},detail:{text:'Alpha'}}]
        load(':'+JSON.stringify({title:'Workspace',widgets}),false)
        load('~Alpha: Saved',false)
      }})
    </script>`}))
  await page.goto('/assets/live/panel.html')
  const layers=page.locator('#surface > div[style*="backdrop-filter"]')
  await expect(layers.first()).toHaveCSS('backdrop-filter','blur(12px)')
  await expect(layers.first()).toHaveCSS('height','52px')
  const zoom=page.locator('#surface > canvas.reflection')
  await expect(zoom).toBeVisible()
  await expect(zoom).toHaveCSS('pointer-events','none')
  expect(await zoom.evaluate(el=>el.getContext('2d').getImageData(5,5,1,1).data[3])).toBe(255)
  const frost=layers.nth(1)
  const options=page.locator('#surface').getByRole('button',{name:'Canvas options'})
  await expect(options).toBeVisible()
  const more=await options.boundingBox()
  await page.mouse.move(more.x+more.width/2,more.y+more.height/2)
  await expect(frost).toHaveCSS('height','34px')
  await activate(page,'Canvas options')
  await expect(frost).toHaveCSS('border-radius','13px')
  await activate(page,'Snap to grid')
  await expect(frost).toBeHidden()
  await activate(page,'Notifications · Unread: 1')
  await expect(frost).toBeVisible()
  await expect(frost).toHaveCSS('backdrop-filter','blur(12px)')
  await expect(frost).toHaveCSS('pointer-events','none')
  const box=await frost.boundingBox()
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x+box.width).toBeLessThanOrEqual(390)
  await activate(page,'Mark read')
  await page.mouse.click(100,500)
  await expect(frost).toBeHidden()
  await expect(layers.first()).toBeVisible()
})

test('narrow planner keeps filters and the first virtual column usable',async ({page})=>{
  await page.setViewportSize({width:420,height:900})
  await page.goto('/assets/live/preview.html?recipe=planner')
  const surface=page.locator('#surface')
  await expect(surface.locator('#access button').first()).toBeAttached()
  await expect(page.locator('#error')).toBeHidden()
  await expect(surface).toHaveScreenshot('planner-narrow.png',{maxDiffPixelRatio:process.env.CI ? 0.015 : 0})
})

test('clicking the active account row again clears it',async ({page})=>{
  await page.goto('/assets/live/preview.html?recipe=crm')
  const surface=page.locator('#surface')
  const open=surface.getByRole('button',{name:'Open',exact:true}).first()
  await expect(open).toBeVisible()
  const position=await open.evaluate(button=>{
    const row=button.getBoundingClientRect(),table=button.closest('#surface').getBoundingClientRect()
    return {x:table.width/3,y:row.y-table.y+row.height/2}
  })
  for(const row of [1,0]){
    await surface.click({position})
    await expect(page.locator('#state')).toContainText(`"row": ${row}`)
  }
})

test('account row actions and nested breadcrumbs preserve the parent draft',async ({page})=>{
  await page.goto('/assets/live/preview.html?recipe=crm')
  await activate(page,'Open',0)
  const company=page.getByRole('textbox',{name:'Company',exact:true})
  await expect(company).toHaveValue('Northwind')
  await company.click()
  await company.press('End')
  await company.pressSequentially(' Ltd')
  await activate(page,'New contact')
  await activate(page,'Northwind')
  await expect(company).toHaveValue('Northwind Ltd')
  await activate(page,'New contact')
  await activate(page,'Accounts CRM')
  await expect(page.getByRole('button',{name:'New account'})).toBeVisible()
})

test('Return exposes invalid feedback and correction restores the description',async ({page})=>{
  await page.goto('/assets/live/preview.html?recipe=billing')
  const email=page.getByRole('textbox',{name:'Send to',exact:true})
  await expect(email).toHaveAttribute('aria-description',"We'll send the receipt here.")
  await email.click()
  await email.press('Enter')
  await expect(email).toHaveAttribute('aria-invalid','true')
  await expect(email).toHaveAttribute('aria-description','This field is required.')
  await expect(page.locator('[aria-live=assertive]')).toContainText('Send to: This field is required.')
  await email.pressSequentially('ada@example.org')
  await email.press('Enter')
  await expect(page.locator('#state')).toContainText('"saved": 1')
  await expect(email).not.toHaveAttribute('aria-invalid','true')
  await expect(email).toHaveAttribute('aria-description',"We'll send the receipt here.")
})

test('sales pagination remains reachable on narrow screens',async ({page})=>{
  await page.setViewportSize({width:322,height:1000})
  await page.goto('/assets/live/preview.html?recipe=insights')
  await expect(page.locator('#access button').first()).toBeAttached()
  await page.locator('#surface').hover()
  await page.mouse.wheel(0,500)
  await activate(page,'Next page')
  await expect(page.locator('#state')).toContainText('"page": 1')
})

test('encrypted backup restores values without passing the password into state',async ({page},testInfo)=>{
  await page.goto('/assets/live/preview.html?recipe=billing')
  const email=page.getByRole('textbox',{name:'Send to'})
  await email.click()
  await email.pressSequentially('ada@example.org')
  await page.getByRole('button',{name:'State',exact:true}).click()
  const backup=page.getByRole('button',{name:'Backup',exact:true})
  await backup.click()
  const password=page.getByLabel('Backup password')
  const value='local test passphrase'
  await password.fill(value)
  await expect(password).toHaveAttribute('type','password')
  await page.getByLabel('Show password').check()
  await expect(password).toHaveAttribute('type','text')
  const download=page.waitForEvent('download')
  await page.getByText('Download backup').click()
  const path=testInfo.outputPath('billing.adria')
  await (await download).saveAs(path)
  await page.getByRole('button',{name:'Reset'}).click()
  await expect(email).toHaveValue('')
  await backup.click()
  await page.locator('input[type=file]').setInputFiles(path)
  await password.fill(value+'x')
  await page.getByText('Restore backup').click()
  await expect(page.getByRole('alert')).toContainText('Check the password')
  await password.fill(value)
  await page.getByText('Restore backup').click()
  await expect(email).toHaveValue('ada@example.org')
  await expect(page.locator('#state')).not.toContainText(value)
})

test('attachment approval stores only the filename',async ({page})=>{
  await page.goto('/assets/live/preview.html?attachment')
  await activate(page,'Choose attachment')
  await expect(page.locator('input[type=file]')).toBeVisible()
  await page.locator('input[type=file]').setInputFiles({
    name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('private content')
  })
  await page.getByRole('button',{name:'Use filename'}).click()
  await expect(page.locator('#state')).toHaveText(JSON.stringify({value:'sample.txt'},null,2))
})

test('copy sends the immutable reference to the clipboard',async ({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write'])
  await page.goto('/assets/live/preview.html?recipe=billing')
  await activate(page,'Copy')
  await expect.poll(()=>page.evaluate(()=>navigator.clipboard.readText())).toBe('INV-2048')
})

test('nested dialogs retain focus and discard restores the draft',async ({page})=>{
  await page.goto('/assets/live/preview.html?recipe=controls')
  await activate(page,/Edit profile/)
  const field=page.getByRole('textbox',{name:'Display name'})
  await expect(field).toBeVisible()
  await field.click()
  await field.press('Control+a')
  await field.pressSequentially('Changed')
  await expect(page.locator('#state')).toContainText('"draft": "Changed"')
  await activate(page,'Name guidelines')
  await page.keyboard.press('Tab')
  await expect(page.locator('#access-overlay :focus')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button',{name:'Name guidelines'})).toBeFocused()
  await expect(field).toHaveValue('Changed')
  await activate(page,'Cancel')
  await activate(page,'Confirm')
  await expect(page.locator('#state')).toContainText('"draft": "Ada"')
})

test('keyboard arrows move between filtered choices and Enter selects one', async ({page})=>{
  await page.goto('/assets/live/preview.html?select')
  await expect(page.locator('#access button').first()).toBeAttached()
  await page.locator('#surface').click({position:{x:93,y:33}})
  const search=page.getByRole('textbox',{name:'Search options'})
  await expect(search).toBeVisible()
  await search.click()
  await search.pressSequentially('e')
  await search.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.locator('#state')).toContainText('"team": 2')
})
