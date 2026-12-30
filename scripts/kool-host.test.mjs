import test from 'node:test'
import assert from 'node:assert/strict'
import {launchKool} from './kool-fixture.mjs'
import {koolHost} from './kool-host.mjs'

test('a connected refresh stops reaching Kool after tool revocation while the app stays open',async t=>{
  const Alpha=await launchKool(t)
  const host=await koolHost(t,{Alpha})
  const headers={Origin:host.origin,Cookie:`session=${host.cookie.value}`,'Content-Type':'application/json'}
  const selection=await fetch(host.origin+'/select/Alpha',{method:'POST',headers})
  const base=host.origin+await selection.text()+'api/v1/'
  const load=async(path,body)=>{
    const response=await fetch(base+path,{headers,method:body?'POST':'GET',body:JSON.stringify(body)})
    assert.equal(response.status,200)
    return response.json()
  }
  async function refresh({revision}){
    const clicked=await load('actions',{id:'costs',revision,action:'onClick:refresh'})
    return load('actions',{id:'costs',revision:clicked.revision,action:'mount'})
  }
  const before=Alpha.reads
  Alpha.setCents(12345)
  const saved=await refresh(await load('workspace'))
  assert.match(JSON.stringify(saved.connected.widgets[0].detail),/\$123\.45/)
  assert.equal(Alpha.reads,before+1)
  host.revokeCosts('Alpha')
  Alpha.setCents(99999)
  const denied=await refresh(saved)
  assert.doesNotMatch(JSON.stringify(denied.connected.widgets[0].detail),/\$999\.99/)
  assert.equal(Alpha.reads,before+1)
})

test('host can mount Genesis or a collection with independent routes and Kit tokens',
  {skip:!process.env.ADRIA_CHROMIUM,timeout:30000},async t=>{
  const Alpha=await launchKool(t)
  const host=await koolHost(t,{Alpha})
  const browser=await (await import('@playwright/test')).chromium.launch({executablePath:process.env.ADRIA_CHROMIUM})
  t.after(()=>browser.close())
  const {expect}=await import('@playwright/test')
  const page=await browser.newPage()
  await page.context().addCookies([host.cookie])
  let mode='genesis'
  await page.route('**/app/*/',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('data-adria-embed="app"',
      `data-adria-embed="${mode}" data-adria-theme="light" data-adria-brand="Kool Assistant" style="--adria-radius:13px"`)
    await route.fulfill({response,body})
  })
  await page.route('**/api/v1/session/prepare',r=>r.fulfill({json:{}}))
  await page.route('**/api/v1/session',r=>r.fulfill({json:{
    agents:[],models:[],messages:[{role:'Assistant',text:'Ready to edit'}]
  }}))
  await page.goto(host.origin)
  await page.evaluate(()=>{
    window.events=[]
    addEventListener('message',e=>{if(e.origin===location.origin && e.data.adria===1) window.events.push(e.data)})
  })
  const open=()=>page.getByRole('button',{name:'Alpha'}).click()
  await open()
  const app=page.frameLocator('iframe')
  const chat=app.getByRole('dialog',{name:'Kool Assistant'})
  await expect(chat).toBeVisible()
  await expect(chat.getByText('Ready to edit')).toBeVisible()
  await expect(chat.getByPlaceholder('Message the agent')).toHaveCSS('border-radius','13px')
  await expect(app.getByRole('button',{name:/Pair|Server|Find app/})).toHaveCount(0)
  await chat.getByPlaceholder('Message the agent').press('Escape')
  await expect.poll(()=>page.evaluate(()=>window.events.some(e=>e.type==='back'))).toBe(true)
  mode='collection'
  await open()
  await expect(app.getByRole('button',{name:'Find app'})).toBeVisible()
  await expect(app.locator('body')).toHaveClass(/light/)
  await expect(app.locator('#server')).toHaveCount(0)
  await app.locator('#surface').click()
  await expect.poll(()=>page.evaluate(()=>window.events.some(e=>e.type==='navigate' && e.id==='costs'))).toBe(true)
})

test('Kool embeds a single app and retires the prior team on switch or revocation',
  {skip:!process.env.ADRIA_CHROMIUM,timeout:45000},async t=>{
  const {chromium,expect}=await import('@playwright/test')
  const Alpha=await launchKool(t)
  const Beta=await launchKool(t,{project:'Beacon',cents:900})
  const host=await koolHost(t,{Alpha,Beta})
  const browser=await chromium.launch({executablePath:process.env.ADRIA_CHROMIUM})
  t.after(()=>browser.close())
  const page=await browser.newPage()
  await page.context().addCookies([host.cookie])
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const events=[]
  page.on('response',r=>{if(r.url().endsWith('/events') && r.ok()) events.push(r.url())})
  await page.goto(host.origin)
  const app=page.frameLocator('iframe')
  const filter=app.getByRole('textbox',{name:'Filter projects'})
  const open=async team=>{
    const next=page.waitForResponse(r=>r.url().endsWith('/workspace') && r.ok())
    await page.getByRole('button',{name:team}).click()
    const response=await next
    const data=await response.json()
    await expect(filter).toBeVisible()
    await expect(app.getByRole('button',{name:/Find app|Canvas options|Server/})).toHaveCount(0)
    return {url:response.url(),data}
  }
  const first=await open('Alpha')
  assert.match(JSON.stringify(first.data),/Atlas/)
  assert.equal((await fetch(first.url)).status,403)
  const actions=first.url.replace(/workspace$/,'actions')
  const denied=await page.request.post(actions,{headers:{Origin:host.origin},data:{id:'private',action:'mount',revision:first.data.revision}})
  assert.equal(denied.status(),403)
  await filter.click()
  await page.keyboard.type('Atl')
  await expect(filter).toHaveValue('Atl')
  for(const width of [390,1080]){
    await page.setViewportSize({width,height:810})
    await expect(filter).toBeFocused()
    await expect(filter).toHaveValue('Atl')
  }
  await expect.poll(async()=>(await Alpha.client.workspace()).connected.widgets[0].state.filter).toBe('Atl')
  await expect.poll(()=>events.length).toBe(1)
  host.disconnect()
  await expect.poll(()=>events.length).toBe(2)
  const second=await open('Beta')
  assert.match(JSON.stringify(second.data),/Beacon/)
  assert.doesNotMatch(JSON.stringify(second.data),/Atlas/)
  await expect(filter).toHaveValue('')
  assert.equal((await page.request.get(first.url)).status(),403)
  assert.equal((await page.request.get(second.url.replace(/workspace$/,'connections'))).status(),403)
  await expect.poll(()=>events.length).toBe(3)
  host.revoke('Beta')
  await expect(filter).toHaveCount(0)
  assert.equal((await page.request.get(second.url)).status(),403)
  await page.getByRole('button',{name:'Beta'}).click()
  await expect(page.locator('main')).toHaveText('Access denied')
  assert.ok(host.audit.some(e=>e.team==='Alpha' && e.operation==='run' && e.outcome==='ok'))
  assert.doesNotMatch(JSON.stringify(host.audit),/Atlas|Beacon|Atl|filter/)
  assert.deepEqual(errors,[])
})
