import test from 'node:test'
import assert from 'node:assert/strict'
import {launchKool} from './kool-fixture.mjs'
import {koolHost} from './kool-host.mjs'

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
