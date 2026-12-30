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
        let points:Vec<f32>=[
${lines.map(line=>'            '+line).join(',\n')}
        ]
        let ink=kit.ink(if bloody { 0xef1848 } else { 0x${svg.match(/fill="#(\w+)"/)[1]} })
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
