.PHONY: all rebuild test frames deps FORCE web
# Concurrent Blood builds in the same workspace supersede one another.
.NOTPARALLEL:

all: adria

.PHONY: mac-app linux-launcher
mac-app: adria
	bash scripts/mac-app.sh

XDG_DATA_HOME ?= $(HOME)/.local/share
linux-launcher: adria
	install -Dm644 deploy/adria-256.png "$(XDG_DATA_HOME)/icons/hicolor/256x256/apps/adria.png"
	mkdir -p "$(XDG_DATA_HOME)/applications"
	printf '%s\n' '[Desktop Entry]' 'Type=Application' 'Name=Adria' 'Exec="$(CURDIR)/adria"' 'Path=$(CURDIR)' 'Icon=adria' 'StartupWMClass=Adria' 'Categories=Development;' > "$(XDG_DATA_HOME)/applications/adria.desktop"

web:
	node web/build.mjs --ui
	node web/embed.mjs
	$(MAKE) rebuild

ifneq ($(wildcard .adria-build/web.h),)
.adria-build/web.h: web/embed.mjs web/connected.js kit/host.css web/demo/index.html docs/assets/live/surface.wasm
	node web/embed.mjs
adria: .adria-build/web.h
endif

rebuild: all

deps: .adria-build/runtime/worker/main.blood
	blood pkg fetch

adria counter: | deps

ifeq ($(shell uname -s),Linux)
export ADRIA_CLANG := $(or $(BLOOD_CC),clang)
export WGPU_PREFIX := $(CURDIR)/.linux
# Direct ld.lld bypasses the library search path and rpath in scripts/linux-cc.
adria counter test frames: private export BLOOD_DIRECT_LD := 0
adria counter test frames: private export BLOOD_CC := $(WGPU_PREFIX)/bin/clang
adria counter: $(WGPU_PREFIX)/bin/clang | $(WGPU_PREFIX)/lib/libwgpu_native.so

$(WGPU_PREFIX)/bin/clang: scripts/linux-cc
	install -Dm755 $< $@

$(WGPU_PREFIX)/lib/libwgpu_native.so:
	bash scripts/linux-wgpu "$${WGPU_PREFIX}"
endif

counter: $(wildcard examples/counter/*.blood kit/*.blood kitmodel/*.blood) workspace.blood package.lock
	blood build counter.main -o counter

app_sources := $(wildcard app/*.blood kit/*.blood kitmodel/*.blood scene/*.blood glass/*.blood glass/mac/* glass/*.c app/*.c .adria-build/web.h) workspace.blood package.lock app/pinch.m scripts/linux-cc scripts/linux-wgpu
worker_sources := workspace.blood kitmodel/primitives.blood scripts/primitives.js scripts/modifiers.js scripts/build-worker.mjs scripts/worker.blood.in scripts/context.js scripts/sdk.js scripts/recipes.js scripts/database.js scripts/normalize.js

worker_sources += package-lock.json $(wildcard tools/*.js tools/*.json) scripts/author.mjs APPLICATIONS.md .agents/skills/adria/SKILL.md examples/gallery-sources.json $(wildcard examples/*.js examples/pages/*.js examples/*/migrations/*.js)
worker_sources += scripts/guide.mjs scripts/helpers.mjs scripts/catalog.mjs scripts/field-catalog.js scripts/modifier-help.js scripts/page-source.mjs scripts/recipes.md
ifeq ($(shell uname -s),Darwin)
app_sources += .adria-build/icon.h
# The app embeds Metal source as bytes. Compile it separately so a shader
# error fails tests even on a macOS runner without a GPU.
.PHONY: test-metal
test: test-metal
test-metal:
	xcrun -sdk macosx metal -x metal -c glass/mac/glass.metal.inc -o /dev/null

adria: .adria-build/icon.h
.adria-build/icon.h: deploy/adria-1024.png
	mkdir -p .adria-build
	xxd -i $< > $@
endif

node_modules/@cfworker/json-schema/package.json:
	npm ci

# Check the output too: a copied binary can be newer than its sources.
# Only save a new fingerprint after the build succeeds.
define build_if_changed
	@set -eu; \
	stamp=.adria-build/$(@F); \
	if [ -z "$(filter rebuild,$(MAKECMDGOALS))" ] && [ $(3) "$@" ] && [ -f "$$stamp" ] && \
	   cksum $@ Makefile $(1) | cmp -s - "$$stamp"; then exit 0; fi; \
	echo "Building $@..."; \
	$(2); \
	mkdir -p .adria-build; \
	cksum $@ Makefile $(1) > "$$stamp.tmp"; \
	mv "$$stamp.tmp" "$$stamp"
endef

adria: FORCE
	$(call build_if_changed,$(app_sources) .adria-build/runtime/worker/main.blood $(worker_sources),blood build adria.main -o adria,-x)

.adria-build/runtime/worker/main.blood: FORCE | node_modules/@cfworker/json-schema/package.json
	$(call build_if_changed,$(worker_sources),node scripts/build-worker.mjs,-f)

test: all counter
	blood test
	blood check
	blood lint
	npm test
	./adria --compile-demo > /dev/null
	./adria --validate examples/apps.json
	./adria --validate examples/schedule.json

frames: all
	node scripts/frames.mjs
