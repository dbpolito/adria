.PHONY: all test frames

all: adria adria-ps

adria: $(wildcard app/*.blood kit/*.blood) workspace.blood package.lock app/pinch.m
	blood build adria.main -o adria

adria-ps: kit/primitives.blood scripts/primitives.js scripts/modifiers.js scripts/build-worker.mjs scripts/worker.blood.in scripts/context.js scripts/sdk.js scripts/normalize.js
	node scripts/build-worker.mjs

test: all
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
