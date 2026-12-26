export default function IconButton({ ui, state }) {
  return ui
    .iconButton("checkmark")
    .variant("ghost")
    .onClick({ toast: "Saved" })
}
