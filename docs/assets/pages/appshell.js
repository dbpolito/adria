export default function AppShell({ ui, state }) {
  return ui.appShell(
    ui.text("Account").size("title"),
    ui.text("Profile and preferences"),
  )
}
