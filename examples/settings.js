import General from "./pages/General.js"
import Notifications from "./pages/Notifications.js"
import Profile from "./pages/Profile.js"

export default function Settings({ ui, state }) {
  return ui.page()
    .title("Settings")
    .color("amber")
    .preview(
      ui.column(
        ui.text("Settings").size("small").color("muted"),
        ui.text("{name}").size("display"),
        ui.text("Workspace preferences").size("small").color("amber"),
      ),
    )
    .detail(
      ui.sidebar(
        General({ ui, state }),
        Notifications({ ui }),
        Profile({ ui, state }),
      )
        .bind("tab")
        .options(["General", "Notifications", "Profile"])
        .color("accent"),
    )
}

export const defaults = {
  "tab": 0,
  "name": "Meridian",
  "owner": "team@example.org",
  "week": 0,
  "compact": 1,
  "reviews": 1,
  "mentions": 0,
  "saved": 0
}
