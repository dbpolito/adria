import { execFile, execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve, extname } from 'node:path'
import { promisify } from 'node:util'
import { setTimeout as wait } from 'node:timers/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'

const out = process.argv[2] ? resolve(process.argv[2]) : mkdtempSync(join(process.env.TMPDIR || '/tmp','adria-captures-'))
console.log('Capture directory:',out)
mkdirSync(out, { recursive: true })
const fixture = JSON.parse(readFileSync('site-demo/workspace.json'))
// The three-card baseline predates the grouped showcase.
delete fixture.showcaseLayout
fixture.workspace.widgets = ['customers','analytics','projects'].map(id => fixture.workspace.widgets.find(w => w.id === id))
fixture.workspace.widgets.forEach((w,i) => {
  delete w.group
  w.position = [400*i,0,0.5]
})
const json = JSON.stringify(fixture)
const tmp = mkdtempSync(join(process.env.TMPDIR || '/tmp', 'adria-visual-'))

async function desktop(width, flow) {
  const env = { ...process.env, HOME: tmp, GDK_BACKEND: 'x11', XDG_CONFIG_HOME: tmp, XDG_DATA_HOME: tmp }
  delete env.WAYLAND_DISPLAY
  const run = (cmd,...args) => execFileSync(cmd,args.map(String),{env,cwd:tmp}).toString().trim()
  const x = spawn('Xvfb',['-displayfd','1','-screen','0',`${width}x790x24`,'-nolisten','tcp','-noreset'],{env,stdio:['ignore','pipe','inherit']})
  let app
  try {
    const display = await Promise.race([once(x.stdout,'data'),once(x,'exit').then(() => null)])
    assert(display, 'Xvfb failed to start')
    env.DISPLAY = ':' + display[0].toString().trim()
    const dir = join(tmp,String(width))
    run(resolve('adria'),'--import-workspace',dir,join(tmp,'fixture.json'))
    app = spawn(resolve('adria'),['--workspace',dir],{env,cwd:tmp,stdio:'inherit'})
    await wait(2900)
    const input = (...args) => run('xdotool',...args)
    input('search','--name','Adria','windowsize',width,790,'windowfocus')
    await flow(input, file => run('import','-window','root',file))
  } finally {
    app?.kill()
    x.kill()
  }
}

async function wasm(width, flow) {
  const server = createServer((req,res) => {
    const name = req.url === '/' ? '/index.html' : req.url
    try {
      if (!/^\/[\w.-]+$/.test(name)) throw Error()
      const data = name === '/workspace.json' ? json : readFileSync('site-demo'+name)
      res.setHeader('Content-Type', ({'.html':'text/html','.wasm':'application/wasm','.js':'text/javascript','.svg':'image/svg+xml'})[extname(name)] || 'application/octet-stream')
      res.end(data)
    } catch { res.writeHead(404).end() }
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const session = `adria-visual-${process.pid}-${width}`
  const env = {...process.env}
  delete env.DISPLAY
  delete env.WAYLAND_DISPLAY
  const browser = async (...args) => (await promisify(execFile)('agent-browser',['--session',session,...args.map(String)],{env})).stdout.trim()
  try {
    await browser('--headed','--webgpu','open','about:blank')
    await browser('set','viewport',width,790)
    await browser('open',`http://127.0.0.1:${server.address().port}`)
    await browser('wait','--fn','!document.querySelector("#loading") && document.querySelector("#error").hidden')
    await flow(browser,async file => {
      if (await browser('eval','document.querySelector("#error").hidden') !== 'true') throw Error(await browser('snapshot'))
      await browser('screenshot',file)
    })
  } finally {
    server.close()
    await browser('close')
  }
}

try {
  writeFileSync(join(tmp,'fixture.json'),JSON.stringify(fixture.workspace))
  for (const host of [desktop,wasm]) for (const width of [470,1080]) {
    const prefix = `${host.name}-${width}`
    if (process.argv[3] && !prefix.startsWith(process.argv[3])) continue
    console.log(prefix)
    await host(width,async (input,capture) => {
      async function shot(name) {
        await wait(850)
        const file = join(tmp,'frame.png')
        await capture(file)
        assert.equal(execFileSync('magick',['identify','-format','%wx%h',file]).toString(),`${width}x790`)
        execFileSync('magick',[file,'-quality','88',join(out,`${prefix}-${name}.webp`)])
      }
      const native = host === desktop
      const move = (x,y) => native ? input('mousemove',x,y) : input('mouse','move',x,y)
      async function click(x,y) {
        await move(x,y)
        if (native) input('click',1)
        else {
          await input('mouse','down')
          await input('mouse','up')
        }
        await wait(450)
      }
      await shot('workspace')
      const narrow = width === 470
      await move(100,110)
      if (native) input('mousedown',1,'mousemove',120,110,'mousemove',140,110,'mouseup',1)
      else {
        await input('mouse','down')
        await input('mouse','move',140,110,'--steps',4)
        await input('mouse','up')
      }
      await shot('pan')
      await click(narrow ? 130 : 250,native ? 395 : narrow ? 310 : 245)
      await shot('app')
      await click(narrow ? 370 : 850,240)
      await click(width / 2,348)
      if (native) input('type','--delay',100,'draft')
      else await input('keyboard','type','draft')
      await shot('dialog')
      await input(native ? 'key' : 'press','Escape')
      await wait(550)
      await click(95,240)
      if (native) input('type','--delay',100,'arbz')
      else await input('keyboard','type','arbz')
      await input(native ? 'key' : 'press',native ? 'BackSpace' : 'Backspace')
      await shot('filter')
      await input(native ? 'key' : 'press','Tab')
      await shot('tab')
      await move(200,420)
      if (native) input('click','--repeat',3,5)
      else await input('mouse','wheel',300)
      await shot('wheel')
      await input(native ? 'key' : 'press',native ? 'Return' : 'Enter')
      await shot('enter')
    })
  }
} finally { rmSync(tmp,{recursive:true,force:true}) }
