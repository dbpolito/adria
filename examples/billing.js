import Invoice from "./pages/Invoice.js"

export default function Billing(context) {
  return Invoice(context)
}

export const defaults = {
  "email": "",
  "amount": "29.00",
  "cycle": 0,
  "reference": "INV-2048",
  "saved": 0
}
