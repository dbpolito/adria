import Accounts from "./pages/Accounts.js"
import Account from "./pages/Account.js"
import Contact from "./pages/Contact.js"

export default function CRM({ ui, state }) {
  const companies = ui.records("companies")
  const account = companies.get(state.account)
  return ui.page().title("Accounts CRM").color("amber").preview(ui.column(
    ui.text("Accounts CRM").size("title"),
    ui.text(companies.rows.length + " companies").size("display"),
    ui.text(state.contacts.length + " contacts").color("amber")
  )).density("md").detail(ui.routes("route", {
    accounts: { render: Accounts },
    account: {
      parent: "accounts", render: Account, title: account ? account.name : "New account",
      leave: () => { state.account = ""; state.row = 0 }
    },
    contact: { parent: "account", render: Contact, title: "New contact" }
  }))
}
