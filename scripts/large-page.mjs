// Both source and rendered update exceed the old 64,000-byte worker frame.
export function gallerySource(count=200) {
  const rows=Array.from({length:count},(_,i)=>`ui.text("Example ${i}: ${"abcd ".repeat(70)}")`)
  return `export default function Gallery({ui,state}) {
    return ui.column(
      ui.button("Next").key("next").onClick(()=>state.count++),
      ui.text(state.count),
      ${rows.join(",\n")}
    )
  }`
}
