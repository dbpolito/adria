import {copyFileSync, cpSync, globSync, mkdirSync, unlinkSync, readFileSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

const root = join(import.meta.dirname, '..')
const members=['app','kit','kitmodel','scene']
const patterns=members.map(member=>`${member}/*.blood`)
export const sources = ['workspace.blood', ...globSync(patterns, {cwd: root})
  .filter(name => !name.endsWith('_tests.blood')).map(name=>name.replaceAll('\\','/'))]

// Headless Metal and WebAssembly use the same app, renderer and portable model.
export function stageWorkspace(dir, {desktop = false} = {}) {
  for (const member of members) mkdirSync(join(dir,member), {recursive:true})
  for (const file of globSync(['*.blood',...patterns], {cwd:dir})) {
    unlinkSync(join(dir,file))
  }
  for (const file of sources) {
    if (!desktop && ['app/optics.blood','app/overlays.blood'].includes(file)) continue
    if (!desktop && ['app/storage.blood','app/oauth.blood','app/query_cache.blood','app/tools.blood','app/author.blood','app/audit.blood','app/agent.blood','app/history.blood','app/service.blood','app/client.blood'].includes(file)) continue
    if (!desktop && file === 'app/main.blood') {
      // Filesystem access are confined to the native entry point.
      writeFileSync(join(dir,file),readFileSync(join(root,file),'utf8').split('pub fn main()',1)[0])
      continue
    }
    if (file === 'workspace.blood' && !desktop) {
      // Omit the standalone desktop example from the staged targets.
      const workspace = readFileSync(join(root,file),'utf8')
      writeFileSync(join(dir,file),workspace.replace(/grants:[\s\S]*?members:/,'members:').replace(/members:\s*\[[^\]]*\]/,`members: ${JSON.stringify(members)}`))
    } else copyFileSync(join(root,file),join(dir,file))
  }
  if (desktop) {
    cpSync(join(root,'glass'),join(dir,'glass'),{recursive:true})
    mkdirSync(join(dir,'examples/counter'),{recursive:true})
    for (const file of globSync('examples/counter/*.blood',{cwd:root})) {
      if (!file.endsWith('_tests.blood')) copyFileSync(join(root,file),join(dir,file))
    }
  }
}
