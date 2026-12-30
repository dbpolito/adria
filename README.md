# Adria

Build small apps and dashboards in JavaScript and arrange them on a native desktop canvas. Each widget opens into a full app, with editable source files and local SQLite storage.

**[Try the live demo](https://adria-demo.dbpolito.dev/)** · [Documentation](https://adria.dbpolito.dev/) · [Examples](examples/) · [Roadmap](ROADMAP.md)

![Adria workspace with nine widgets for customers, revenue, projects and team planning](examples/previews/canvas.png)

## Try it

Open **Sales analytics** in the demo and filter by region, or drag a task across the **Product roadmap**. Press **Esc** to return to the canvas. The browser demo resets on reload.

| [Sales analytics](examples/insights.js) | [Product roadmap](examples/projects.js) |
| --- | --- |
| ![Monthly sales chart and regional targets](examples/previews/insights.png) | ![Tasks grouped by backlog, in progress and completed](examples/previews/projects.png) |

## Run

You'll need Git, Node.js 24.2+, [Blood](https://github.com/anomalyco/blood) 0.0.28 and the [macOS](GUIDE.md#run) or [Linux](GUIDE.md#linux) build dependencies. [Windows support is experimental](GUIDE.md#windows).

```sh
git clone https://github.com/dbpolito/adria.git
cd adria
blood toolchain install 0.0.28
./run.sh
```

The first launch creates a local workspace with 30 examples. Open an app and press **⌘E** (**Ctrl+E** on Linux and Windows) to edit its JavaScript.

Prefer to describe a change? Connect an [ACP agent](MCP.md#genesis), open **Genesis** with **⌘K** or **Ctrl+K**, and try:

> Add a priority filter to the Product roadmap. Keep my existing tasks.

## Go further

- [Desktop guide](GUIDE.md) — shortcuts, workspaces and backups
- [Write an app](APPLICATIONS.md) — components, linked pages and SQLite
- [Connect tools and agents](MCP.md) — MCP and Genesis
- [Share a workspace](SERVER.md) or [embed Adria in your product](engine/README.md)
- [Build native interfaces with Kit](kit/README.md)
