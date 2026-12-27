export default function IconButton({ ui, state }) {
  return ui
    .iconButton("lucide:bookmark")
    .label("Bookmark")
    .variant("ghost")
    .onClick({ toast: "Saved" })
}
