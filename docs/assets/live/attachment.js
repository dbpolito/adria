// Only a confirmed basename crosses the same boundary as native file choosers.
export function chooseAttachment(commit) {
  const dialog=document.createElement('dialog')
  dialog.style.cssText='max-width:min(400px,85vw);border:1px solid #8886;border-radius:12px;padding:20px;color-scheme:inherit'
  dialog.innerHTML=`<form method="dialog">
    <strong>Choose an attachment</strong>
    <p>Only the filename will be saved. The file stays on this device.</p>
    <label style="display:grid;gap:12px;padding:24px;border:1px dashed #888;border-radius:8px">
      Drop a file here or browse
      <input type="file" style="max-width:100%">
      <output aria-live="polite"></output>
      <img hidden alt="Local preview" style="max-width:100%;max-height:180px">
    </label>
    <p><button value="cancel">Cancel</button> <button value="apply" disabled>Use filename</button></p>
  </form>`
  const find=s=>dialog.querySelector(s)
  const input=find('input'),drop=find('label'),image=find('img')
  let selected,url
  function show(file) {
    if(url) URL.revokeObjectURL(url)
    selected=file
    image.hidden=true
    if(file && ['image/png','image/jpeg','image/webp'].includes(file.type) && file.size<10*1024*1024) {
      image.src=url=URL.createObjectURL(file)
      image.hidden=false
    }
    find('output').textContent=file ? `${file.name} · ${file.size.toLocaleString()} bytes` : ''
    find('[value=apply]').disabled=!file
  }
  input.onchange=()=>show(input.files[0])
  dialog.ondragover=e=>e.preventDefault()
  dialog.ondrop=e=>{
    e.preventDefault()
    if(drop.contains(e.target)) {
      input.value=''
      show(e.dataTransfer.files[0])
    }
  }
  dialog.onclose=()=>{
    if(url) URL.revokeObjectURL(url)
    dialog.remove()
    // An empty reply releases the pending target without changing its binding.
    commit(dialog.returnValue==='apply' && selected ? selected.name : '')
  }
  document.body.append(dialog)
  dialog.showModal()
}
