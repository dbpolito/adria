# UI kit research

These are API and interaction references for contributors. Adria renders its own
controls in Blood and uses the same page definitions on desktop and the web.

| Reference | Pattern | Application in Adria |
| --- | --- | --- |
| [Flux UI buttons](https://fluxui.dev/components/button) | A small set of visual variants works across button sizes and groups. The reference explains when to use primary emphasis. | `filled` gives a secondary action a visible background. `danger` identifies a destructive action. Both use the existing button renderer. |
| [Filament form fields](https://filamentphp.com/docs/5.x/forms/overview#adding-helper-text) | Fluent methods keep instructions next to the binding. Separating helper text from placeholders keeps help visible during edits. | Chain `.description()` and `.error()` on the field. The page decides when to validate. |
| [OpenCode Field](https://github.com/anomalyco/opencode/blob/dev/packages/ui/src/forms/field/field.tsx) and [Button](https://github.com/anomalyco/opencode/blob/dev/packages/ui/src/actions/button/button.tsx) | Field separates prefix, control and suffix. Button separates intent from loading and disabled states. | A unit stays outside the editor and the stored value. A busy destructive button keeps its visual intent. |
| [shadcn/ui Field](https://ui.shadcn.com/docs/components/field) and [Empty](https://ui.shadcn.com/docs/components/empty) | Compose feedback and recovery actions from smaller pieces. | `ui.emptyState()` returns a card with a heading, optional description and optional button group. It inherits card modifiers. |

## Follow-up ideas

- **Accessible feedback:** expose descriptions, errors and invalid state through
  the Blood field accessibility API and its browser mirror. Check that a screen
  reader announces a change once, without moving focus.
- **Button icons:** the shared caption now supports leading and trailing symbols.
  Extend vector coverage for platforms with limited font support.
- **Repeatable fields:** `ui.repeater` follows the add, reorder and remove pattern
  in [Filament’s repeater](https://filamentphp.com/docs/5.x/forms/repeater).
  Nested editor paths would remove the need for separate scalar bindings.

When adding a modifier, update `scripts/modifiers.js` and `scripts/modifier-help.js`.
The editor and reference pages consume both. Keep the interactive example in
`scripts/catalog.mjs` so the gallery and documentation exercise the same API.
