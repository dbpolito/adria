import {readFileSync} from "node:fs"
import {transformSync} from "esbuild"
import {containers, modifiers, pageModifiers} from "./modifiers.js"

export {containers, modifiers, pageModifiers}

const source = readFileSync(new URL("../kitmodel/primitives.blood", import.meta.url), "utf8")

function keys(name) {
  const match = source.match(new RegExp(`fn ${name}\\(\\)\\s*->\\s*Vec<str>\\s*\\{([^}]*)\\}`))
  if (!match) throw Error(`Missing ${name} in primitives.blood`)
  return JSON.parse(match[1])
}

export const components = keys("component_keys")
export const feedback = keys("feedback_keys")
export const entries = keys("entry_keys")
const reactiveChange = keys("reactive_change_keys")
const reactiveSubmit = keys("reactive_submit_keys")
export const change = [...keys("explicit_change_keys"), ...reactiveChange]
export const submit = [...keys("explicit_submit_keys"), ...reactiveSubmit]

export function embedSdk(js) {
  const source=js.replace("ADRIA_RECIPES", () => readFileSync(new URL("./recipes.js",import.meta.url),"utf8").replaceAll("\r\n","\n"))
    .replace("ADRIA_DATABASE", () => readFileSync(new URL("./database.js",import.meta.url),"utf8").replaceAll("\r\n","\n"))
    .replaceAll("ADRIA_CONTAINERS", JSON.stringify(containers))
    .replaceAll("ADRIA_PAGE_MODIFIERS", JSON.stringify(pageModifiers))
    .replaceAll("ADRIA_MODIFIERS", JSON.stringify(modifiers))
    .replaceAll("ADRIA_REACTIVE_CHANGE", JSON.stringify(reactiveChange))
    .replaceAll("ADRIA_REACTIVE_SUBMIT", JSON.stringify(reactiveSubmit))
  return transformSync(source,{minifyWhitespace:true,minifyIdentifiers:true}).code
}
