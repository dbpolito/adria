export default function Sheet({ ui, state }) {
  return ui
    .sheet("cells")
    .options(["Item", "Units", "Cost"])
    .columns(3)
    .limit(2)
}

export const defaults = {
  "cells": "Paper|2|15|Ink|1|34"
}
