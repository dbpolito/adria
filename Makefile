.PHONY: all test frames deps
# Concurrent Blood builds in the same workspace supersede one another.
.NOTPARALLEL:

all: adria adria-ps

deps:
	blood pkg fetch

adria counter: | deps

ifeq ($(shell uname -s),Linux)
export ADRIA_CLANG := $(or $(BLOOD_CC),clang)
export WGPU_PREFIX := $(CURDIR)/.linux
adria counter test frames: private export BLOOD_CC := $(WGPU_PREFIX)/bin/clang
adria counter: $(WGPU_PREFIX)/bin/clang | $(WGPU_PREFIX)/lib/libwgpu_native.so

$(WGPU_PREFIX)/bin/clang: scripts/linux-cc
	install -Dm755 $< $@

$(WGPU_PREFIX)/lib/libwgpu_native.so:
	bash scripts/linux-wgpu "$${WGPU_PREFIX}"
endif

counter: $(wildcard examples/counter/*.blood kit/*.blood) workspace.blood package.lock
	blood build counter.main -o counter

adria: $(wildcard app/*.blood kit/*.blood) workspace.blood package.lock app/pinch.m app/linux.c app/windows.c
	blood build adria.main -o adria

adria-ps: kit/primitives.blood scripts/primitives.js scripts/modifiers.js scripts/build-worker.mjs scripts/worker.blood.in scripts/context.js scripts/sdk.js scripts/normalize.js
	node scripts/build-worker.mjs

test: all counter
	blood test
	blood check
	blood lint
	npm test
	./adria --compile-page examples/customers.js examples/analytics.js examples/projects.js examples/settings.js > /dev/null
	./adria --compile-page examples/showcase.js examples/report.js > /dev/null
	./adria --validate examples/apps.json
	./adria --validate examples/schedule.json

frames: all
	node scripts/frames.mjs
