// Development adapter for the example generator and protocol tests only.
import {execFileSync} from "node:child_process"
import {fileURLToPath} from "node:url"

const suffix = process.platform === "win32" ? ".exe" : ""
export const binary=fileURLToPath(new URL(`../adria-ps${suffix}`,import.meta.url))
export const app=fileURLToPath(new URL(`../adria${suffix}`,import.meta.url))

export async function run(request) {
  const reply=execFileSync(binary,[],{input:JSON.stringify(request)+"\n",encoding:"utf8",timeout:3000}).trim()
  if(reply.startsWith("!")) throw Error(reply.slice(1))
  return reply
}
