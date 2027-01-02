<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/Adria-Logo.svg">
    <img src="docs/assets/brand/Adria-Light.svg" width="112" alt="Adria">
  </picture>
</h1>

<p align="center">
  A native desktop canvas for JavaScript apps and dashboards.<br>
  <a href="https://dbpolito.github.io/adria/demo/"><strong>Try the demo</strong></a> ·
  <a href="https://github.com/dbpolito/adria/releases/tag/v0.1.1"><strong>Download v0.1.1 preview</strong></a> ·
  <a href="https://dbpolito.github.io/adria/">Documentation</a> ·
  <a href="#run">Quick start</a> ·
  <a href="examples/">Examples</a> ·
  <a href="ROADMAP.md">Roadmap</a>
</p>

Arrange widgets on the canvas and open any one to work in the full app. Edit the JavaScript yourself or ask an AI agent to change it. Adria keeps your records in SQLite on your computer.

![Adria workspace with nine widgets for customers, revenue, projects and team planning](examples/previews/canvas.png)

## Try it

Explore six groups of apps in the [showcase](https://dbpolito.github.io/adria/demo/). Open **Gallery** in **Getting started**, filter **Sales analytics** by region, or drag a task across the **Product roadmap**. Press **Esc** to return to the canvas. The demo resets on reload.

| [Sales analytics](examples/insights.js) | [Product roadmap](examples/projects.js) |
| --- | --- |
| ![Monthly sales chart and regional targets](examples/previews/insights.png) | ![Tasks grouped by backlog, in progress and completed](examples/previews/projects.png) |

## Run

[Download the desktop preview](https://github.com/dbpolito/adria/releases/tag/v0.1.1) for **Linux x86-64** or **macOS 15+ on Apple Silicon**. See the [installation guide](INSTALL.md) for checksum verification and first launch. The Mac build is ad hoc signed and not notarized, so Gatekeeper may block it.

### Build from source

You'll need Git, Node.js 24.2+, [Blood](https://github.com/anomalyco/blood) 0.0.30 and the [macOS](GUIDE.md#run) or [Linux](GUIDE.md#linux) build dependencies. [Windows support is experimental](GUIDE.md#windows).

```sh
git clone https://github.com/dbpolito/adria.git
cd adria
blood toolchain install 0.0.30
./run.sh
```

The first launch creates a local workspace with 30 examples. Open an app and press **⌘E** (**Ctrl+E** on Linux and Windows) to edit its JavaScript.

Try the experimental [tray panel](GUIDE.md#tray-panel) with
`./run.sh --tray counter --page examples/counter.js`. Open the Adria icon
in your menu bar or system tray to show the floating page.

Run `./run.sh --overlay-showcase` to try three floating widgets without a
workspace or MCP setup. Drag a preview to move it, click to fill the usable
display, press Escape to restore the cards or click × to close.
Add `--glass` for translucent panels with native background blur on macOS.
The local MCP server can also [show temporary desktop overlays](MCP.md#desktop-overlays)
at specified positions without starting tray mode.

Prefer to describe a change? Connect an [ACP agent](MCP.md#genesis), open **Genesis** with **⌘K** or **Ctrl+K**, and try:

> Add a priority filter to the Product roadmap. Keep my existing tasks.

## Go further

- [Desktop guide](GUIDE.md) — shortcuts, workspaces and backups
- [Write an app](APPLICATIONS.md) — components, linked pages and SQLite
- [Connect tools and agents](MCP.md) — MCP and Genesis
- [Share a workspace](SERVER.md) or [embed Adria in your product](engine/README.md)
- [Build native interfaces with Kit](kit/README.md)

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)
