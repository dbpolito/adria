// Build the production renderer with a headless Metal entry point.
import {execFileSync} from "node:child_process"
import {copyFileSync,cpSync,globSync,mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {stageWorkspace} from "./workspace.mjs"

const root=join(import.meta.dirname,"..")
const docs=process.argv.includes("--docs")
const out=process.env.ADRIA_FRAMES_DIR || join(root,docs?"docs/assets/images":"examples/frames")
const fullSize=new Set(["drawer","dialog","popover","contextmenu"])

function cropArgs(frame) {
  const data=readFileSync(frame)
  let start=0
  for(let i=0;i<3;i++) {
    start=data.indexOf(10,start)+1
    if(!start) throw Error(`Invalid PPM header: ${frame}`)
  }
  const pixels=data.subarray(start)
  const row=800*3
  const bg=Buffer.alloc(row,pixels.subarray(-3))
  for(let y=789;y>0;y--) {
    if(!pixels.subarray(y*row,(y+1)*row).equals(bg))
      return ["-vf",`crop=768:${Math.min(790,y+26)-66}:16:66`]
  }
  throw Error(`No content found in ${frame}`)
}

mkdirSync(out,{recursive:true})
const tmp=mkdtempSync(join(tmpdir(),"adria-frames-"))
try {
  const source=join(tmp,"src")
  stageWorkspace(source,{desktop:true})
  cpSync(join(root,".adria-build/runtime"),join(source,".adria-build/runtime"),{recursive:true})
  if(process.platform==="darwin") copyFileSync(join(root,".adria-build/icon.h"),join(source,".adria-build/icon.h"))
  for(const file of ["package.lock","app/pinch.m","app/linux.c","app/windows.c","app/capture.c","app/panel.c"]) copyFileSync(join(root,file),join(source,file))
  const main=join(source,"app/main.blood")
  const body=readFileSync(main,"utf8").split("pub fn main()",1)[0]
  const template=name=>readFileSync(join(import.meta.dirname,name),"utf8")
  writeFileSync(main,body+template("snap.txt")+template(docs?"docs.txt":"frames.txt"))
  execFileSync("blood",["build","adria.main","-o","frames"],{cwd:source,stdio:"inherit"})
  for(const folder of ["examples","adria"]) symlinkSync(join(root,folder),join(tmp,folder))
  const scenes=docs?globSync(join(root,"docs/assets/scenes/*.json")).sort():[]
  try {
    execFileSync(join(source,"frames"),scenes,{cwd:tmp,timeout:180000,killSignal:"SIGKILL",stdio:"inherit"})
  } catch(error) {
    if(!process.env.ADRIA_FRAMES_DIR) throw error
    console.error(error.message)
    process.exitCode=error.status || 1
  }
  for(const frame of globSync("*.ppm",{cwd:tmp})) {
    const stem=frame.slice(0,-4)
    const input=join(tmp,frame)
    const crop=docs&&!fullSize.has(stem)?cropArgs(input):[]
    execFileSync("ffmpeg",["-loglevel","error","-y","-i",input,...crop,join(out,stem+".png")],{stdio:"inherit"})
  }
} finally {
  rmSync(tmp,{recursive:true,force:true})
}
