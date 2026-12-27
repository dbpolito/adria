import Setup from "./pages/Setup.js"
import Ready from "./pages/Ready.js"

export default function Onboarding({ ui }) {
  return ui.routes("route", {
    setup: { render: Setup },
    ready: { parent: "setup", title: "Ready", render: Ready }
  })
}

export const defaults = {
  "step": 0,
  "name": "",
  "tag": "",
  "tags": [
    "Product",
    "Sales"
  ],
  "route": "setup"
}
