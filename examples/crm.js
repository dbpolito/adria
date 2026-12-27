import Accounts from "./pages/Accounts.js"
import Account from "./pages/Account.js"
import Contact from "./pages/Contact.js"

export default function CRM({ db, ui, state }) {
  const companies = db.table("companies")
  const account = state.account && companies.find(state.account)
  return ui.page().title("Accounts CRM").color("amber").preview(ui.column(
    ui.text("Accounts CRM").size("title"),
    ui.text(companies.count() + " companies").size("display"),
    ui.text(db.table("contacts").count() + " contacts").color("amber")
  )).density("md").detail(ui.routes("route", {
    accounts: { render: Accounts },
    account: {
      parent: "accounts", render: Account, title: account ? account.name : "New account",
      leave: () => { state.account = ""; state.row = 0 }
    },
    contact: { parent: "account", render: Contact, title: "New contact" }
  }))
}

export const defaults = {
  "query": "",
  "page": 0,
  "row": 0,
  "sort": 0,
  "route": "accounts",
  "account": "",
  "company": "",
  "amount": "0",
  "stage": 0,
  "person": "",
  "email": "",
  "sequence": {
    "next": 10
  }
}
