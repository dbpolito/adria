import Buttons from "./pages/Buttons.js"

export default function Controls(context) {
  const {ui} = context
  return ui.page().title("Controls").preview(ui.column(
    ui.text("Controls").size("title"),
    ui.row(ui.badge("Success").color("mint"), ui.badge("In progress").color("accent")),
    ui.progress("72").color("accent")
  )).detail(Buttons(context))
}

export const defaults = {
  "draft": "Ada",
  "saved": 0,
  "search": "",
  "project": 0,
  "updates": 1,
  "checked": 1,
  "delivery": 0,
  "layout": 0,
  "amount": 72,
  "assignee": 0
}
