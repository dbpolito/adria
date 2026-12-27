// Host-only. Never send the passphrase, key, or source code to the page VM.
const utf8=new TextEncoder()
const limit=524288
async function derive(password,salt,usage) {
  const material=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},
    material,{name:'AES-GCM',length:256},false,[usage])
}
const params=(recipe,iv)=>({name:'AES-GCM',iv,additionalData:utf8.encode('adria-state-v1:'+recipe)})

export async function saveState(recipe,state,password) {
  if(password.length<12) throw Error('Use at least 12 characters.')
  const bytes=utf8.encode(JSON.stringify(state))
  if(bytes.length>limit) throw Error('State exceeds 512 KiB.')
  const salt=crypto.getRandomValues(new Uint8Array(16))
  const iv=crypto.getRandomValues(new Uint8Array(12))
  const encrypted=await crypto.subtle.encrypt(params(recipe,iv),await derive(password,salt,'encrypt'),bytes)
  return new Blob([salt,iv,encrypted],{type:'application/octet-stream'})
}

export async function openState(recipe,file,password) {
  if(!file || file.size<46 || file.size>limit+44) throw Error('Choose a valid Adria backup.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  const key=await derive(password,bytes.subarray(0,16),'decrypt')
  try {
    const plain=await crypto.subtle.decrypt(params(recipe,bytes.subarray(16,28)),key,bytes.subarray(28))
    const state=JSON.parse(new TextDecoder().decode(plain))
    if(!state || typeof state!=='object' || Array.isArray(state)) throw Error()
    return state
  } catch { throw Error('Check the password and choose a backup from this template.') }
}

export function backupDialog(recipe,state,restore) {
  const dialog=document.createElement('dialog')
  dialog.setAttribute('aria-label','Encrypted backup')
  dialog.innerHTML=`<form>
    <strong>Encrypted backup</strong>
    <p>Save live values to a local file. Restoring replaces the current values and resets the script to the original template.</p>
    <label>Backup password <input type="password" autocomplete="off" required minlength="12" maxlength="512"></label>
    <label><input type="checkbox"> Show password</label>
    <p>Use at least 12 characters. A lost password cannot be recovered.</p>
    <button value="apply">Download backup</button>
    <hr>
    <label>Backup to restore <input type="file" accept=".adria"></label>
    <p role="alert"></p>
    <button value="restore">Restore backup</button>
    <button type="button">Cancel</button>
  </form>`
  const find=s=>dialog.querySelector(s)
  const password=find('[type=password]')
  const form=find('form')
  find('[type=checkbox]').onchange=e=>password.type=e.target.checked?'text':'password'
  find('[type=button]').onclick=()=>dialog.close()
  dialog.onclose=()=>{form.reset();dialog.remove()}
  form.onsubmit=async e=>{
    e.preventDefault()
    const saving=e.submitter?.value==='apply'
    const buttons=form.querySelectorAll('button:not([type=button])')
    for(const b of buttons) b.disabled=true
    const value=password.value
    password.value=''
    try {
      if(saving) {
        const blob=await saveState(recipe,state,value)
        if(!dialog.open) return
        const link=document.createElement('a')
        link.href=URL.createObjectURL(blob)
        link.download=recipe+'.adria'
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),1000)
      } else {
        const restored=await openState(recipe,find('[type=file]').files[0],value)
        if(!dialog.open) return
        restore(restored)
      }
      dialog.close()
    } catch(error) {
      find('[role=alert]').textContent=error.message
      for(const b of buttons) b.disabled=false
      password.focus()
    }
  }
  document.body.append(dialog)
  dialog.showModal()
}
