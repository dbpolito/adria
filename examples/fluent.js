import GreetingForm from "./pages/GreetingForm.js"

export default function Greeting(context) {
  return GreetingForm(context)
}

export const defaults = {
  "name": "",
  "greeting": "Hello!"
}
