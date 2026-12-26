.PHONY: all test frames

all: adria adria-ps

adria: $(wildcard *.blood) package.lock pinch.m
	blood build -o adria

adria-ps: scripts/build-worker.py scripts/worker.blood.in scripts/context.js scripts/sdk.js scripts/normalize.js
	python3 scripts/build-worker.py

test: all
	blood test
	blood check
	blood lint
	npm test
	./adria --validate examples/showcase.json
	./adria --validate examples/apps.json
	./adria --validate examples/schedule.json

frames: all
	python3 scripts/frames.py
