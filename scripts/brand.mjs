// Regenerate checked-in artwork only when the supplied mark changes.
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import earcut from 'earcut'
import svgpath from 'svgpath'

const svg=readFileSync('docs/assets/brand/Adria-Mark.svg','utf8')
// Keep the original mark and give it a light tile for contrast on dark docks.
const tile=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <rect x="100" y="100" width="824" height="824" rx="188" fill="#faf9ff"/>
  ${svg.replace('<svg ', '<svg x="190" y="171" width="644" height="644" ')}
</svg>`
for(const size of [256,1024]){
  writeFileSync(`deploy/adria-${size}.png`,execFileSync('rsvg-convert',['-w',String(size)],{input:tile}))
}

// Use the original transparent mark at 2x for the native 24-point toolbar.
const png=execFileSync('rsvg-convert',['-w','48'],{input:svg})
const bytes=[]
for(let i=0;i<png.length;i+=32) bytes.push(png.subarray(i,i+32).join(','))

// Canvas fallback for hosts without uploaded textures.
const triangles=[]
for(const [,d] of svg.matchAll(/<path [^>]*\bd="([^"]+)"/g)){
  const points=[]
  svgpath(d).abs().iterate(([cmd,a,b,c,e,f,g],_,x,y)=>{
    if(cmd==='M'||cmd==='L') points.push(a,b)
    else if(cmd==='H') points.push(a,y)
    else if(cmd==='C'){
      for(let i=1;i<=8;i++){
        const t=i/8,u=1-t
        const curve=(p,q,r,s)=>u**3*p+3*u*u*t*q+3*u*t*t*r+t**3*s
        points.push(curve(x,a,c,f),curve(y,b,e,g))
      }
    }else if(cmd!=='Z') throw Error(`Unsupported command ${cmd}`)
  })
  for(const i of earcut(points)) triangles.push(points[i*2]-385,points[i*2+1]-1)
}
if(!triangles.length) throw Error('Missing mark geometry')
// ui.web supports strokes but omits the native triangle plane. Intersect
// the same mesh with pixel rows and merge adjacent spans at build time.
const spans=[]
for(let y=0.5;y<24;y++){
  const rows=[]
  for(let i=0;i<triangles.length;i+=6){
    const xs=[]
    for(let j=0;j<6;j+=2){
      const a=i+j,b=i+(j+2)%6
      const ya=triangles[a+1]/32,yb=triangles[b+1]/32
      if((ya>y)!==(yb>y)) xs.push((triangles[a]+(triangles[b]-triangles[a])*(y-ya)/(yb-ya))/32)
    }
    if(xs.length) rows.push([Math.min(...xs),Math.max(...xs)])
  }
  for(const [x,end] of rows.sort((a,b)=>a[0]-b[0])){
    const last=spans.at(-1)
    if(last && last[0]===y && x<=last[2]+0.001) last[2]=Math.max(last[2],end)
    else spans.push([y,x,end])
  }
}
const lines=[]
for(let i=0;i<triangles.length;i+=18) lines.push(triangles.slice(i,i+18).map(n=>n.toFixed(1)).join(','))
writeFileSync('app/brand.blood',`namespace adria

// Generated from Adria-Mark.svg by node scripts/brand.mjs.
priv fn brand_png() -> Vec<u8> {
    [
${bytes.map(line=>'        '+line).join(',\n')}
    ]
}

priv fn brand_ink(ink:ui.Color,p:ui.canvas.Pt,shine:bool) -> ui.Color {
    if !shine { return ink }
    ui.Color.mix_srgb(ink,kit.ink(0xffffff),brand_light(p.x,p.y))
}

priv fn brand_mark(mut v:ui.View<Msg>,bloody:bool=false,shine:bool=false) {
    v.canvas_static("brand",ui.Size { w:24.0,h:24.0 }) { mut c =>
        let ink=kit.ink(if bloody { 0xef1848 } else { 0x${svg.match(/fill="#(\w+)"/)[1]} })
        if std.os.target() is .Wasm {
            let spans:Vec<f32>=[
${spans.map(row=>'                '+row.map(n=>n.toFixed(2)).join(',')).join(',\n')}
            ]
            for i in 0..spans.len()/3 {
                let j=i*3
                let a=kit.pt(spans[j+1],spans[j])
                let b=kit.pt(spans[j+2],spans[j])
                c.line(a,b,ui.canvas.StrokeStyle { ink:brand_ink(ink,a,shine),width:1.0 })
            }
            return
        }
        let points:Vec<f32>=[
${lines.map(line=>'            '+line).join(',\n')}
        ]
        for i in 0..points.len()/6 {
            let j=i*6
            let a=kit.pt(points[j]/32.0,points[j+1]/32.0)
            let b=kit.pt(points[j+2]/32.0,points[j+3]/32.0)
            let d=kit.pt(points[j+4]/32.0,points[j+5]/32.0)
            c.tri(a,b,d,brand_ink(ink,a,shine),brand_ink(ink,b,shine),brand_ink(ink,d,shine),0)
        }
    }
}
`)
