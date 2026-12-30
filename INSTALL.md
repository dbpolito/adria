# Adria v0.1.0 preview

Choose your platform on the [release page](https://github.com/dbpolito/adria/releases/tag/v0.1.0).
Download both the `.tar.gz` archive and its `.sha256` file into an empty
directory. Open a terminal there. Stop if verification fails. A checksum
checks the download against the release files; it does not verify a developer
signature.

## Linux x86-64

Built on Ubuntu 24.04. Use an X11 or Wayland desktop with GTK 3 and a
working Vulkan driver. Keep `adria`, `lib/` and `examples/` together.
Ubuntu runtime packages include `libgtk-3-0t64`, `libxcb-randr0`,
`libvulkan1` and `fonts-dejavu-core`. Install the Vulkan driver for your
GPU, such as `mesa-vulkan-drivers` for supported Intel and AMD hardware.

```sh
sha256sum -c adria-v0.1.0-preview-linux-x86_64.tar.gz.sha256
tar -xzf adria-v0.1.0-preview-linux-x86_64.tar.gz
cd adria-v0.1.0-preview-linux-x86_64
./adria --showcase
```

Close the temporary showcase. To keep edits in a separate workspace:

```sh
./adria --workspace "$HOME/Adria.workspace"
```

Running `./adria` without arguments stores `Adria.workspace` in your
current directory. Keep that directory safe when replacing the application.
This build includes the [connected browser client](https://github.com/dbpolito/adria/blob/v0.1.0/SERVER.md).

## macOS 15+ on Apple Silicon

```sh
shasum -a 256 -c adria-v0.1.0-preview-macos-arm64.tar.gz.sha256
tar -xzf adria-v0.1.0-preview-macos-arm64.tar.gz
codesign --verify --strict adria-v0.1.0-preview-macos-arm64/Adria.app
```

Drag `Adria.app` to Applications. This desktop build is **ad hoc signed
and not notarized**. Gatekeeper may block it. If that happens, use the
[browser demo](https://dbpolito.github.io/adria/demo/) or
[build locally](https://github.com/dbpolito/adria/blob/v0.1.0/GUIDE.md#run).
The macOS preview omits the connected browser client.

Open Adria from Applications to keep your work in
`~/Library/Application Support/Adria/Adria.workspace`. For a temporary tour:

```sh
/Applications/Adria.app/Contents/MacOS/Adria --showcase
```

## First run and removal

Press **Ctrl+P** on Linux or **⌘P** on macOS, type `Customers` and press
Enter. Try **+ Company**. Press Escape to return to the canvas. The showcase
discards local edits on close. Use test data. Agent settings and external
actions can persist. The native HTTP client uses unaudited TLS; avoid
production credentials and sensitive data.

Before upgrading or removing Adria, close it and back up any workspace you
want to keep. See the [backup guide](https://github.com/dbpolito/adria/blob/v0.1.0/GUIDE.md#checkpoints-and-portable-workspaces).
Remove the extracted Linux directory after moving any workspaces out, or
move `Adria.app` to the Trash on macOS. Workspaces outside the installation
and user settings remain on disk.
