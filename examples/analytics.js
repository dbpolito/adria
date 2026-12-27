import Revenue from "./pages/Revenue.js"

export default function Analytics({ ui, state }) {
  return ui.page()
    .title("Revenue overview")
    .color("lilac")
    .preview(
      ui.column(
        ui.text("Revenue overview").size("small").color("muted"),
        ui.text("{pick:period,$48k,$94k,$198k}").size("display"),
        ui.text("{customers} companies").size("small").color("lilac"),
      ),
    )
    .detail(Revenue({ ui, state }))
}

export const defaults = {
  "period": 0,
  "sample": 11,
  "customers": 8,
  "periods": [
    [
      [
        12,
        16,
        15,
        22,
        24,
        29,
        26,
        32,
        37,
        36,
        41,
        48
      ],
      [
        9,
        12,
        13,
        14,
        20,
        19,
        22,
        23,
        27,
        26,
        33,
        39
      ]
    ],
    [
      [
        20,
        31,
        28,
        48,
        59,
        52,
        66,
        79,
        82,
        78,
        89,
        94
      ],
      [
        18,
        23,
        28,
        32,
        43,
        48,
        55,
        59,
        62,
        69,
        70,
        77
      ]
    ],
    [
      [
        28,
        42,
        51,
        64,
        76,
        93,
        119,
        108,
        136,
        162,
        175,
        198
      ],
      [
        19,
        31,
        35,
        46,
        65,
        80,
        87,
        97,
        110,
        106,
        128,
        141
      ]
    ]
  ],
  "channels": [
    [
      56,
      39,
      21,
      18
    ],
    [
      44,
      31,
      35,
      12
    ],
    [
      68,
      44,
      37,
      29
    ]
  ]
}
