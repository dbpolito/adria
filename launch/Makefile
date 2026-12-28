# Use a dedicated checkout of anomalyco/bloodshot at 34aee4efba180cd961e19bf9f867f3abe26998d4.
SHELL := /bin/bash
BLOODSHOT ?= $(HOME)/Projects/anomalyco/bloodshot
ifeq ($(shell uname -s),Linux)
export WGPU_HOME ?= $(abspath ../.linux)
endif
ROOT := $(BLOODSHOT)
TARGET := $(ROOT)/target

.PHONY: build render preview lint
build:
	mkdir -p "$(TARGET)"
	cp adria.blood "$(ROOT)/src/examples/flagship/"
	cp Adria-window.mp4 Canvas.mp4 "$(TARGET)/"
	rsvg-convert -w 768 ../docs/assets/brand/Adria-Mark.svg -o "$(TARGET)/mark.png"
	sed 's|<g id="symbol" fill="#7D4DFB">|<defs><linearGradient id="ruby" x2="25%" y2="100%"><stop stop-color="\#ff8093"/><stop offset=".33" stop-color="\#ff163e"/><stop offset=".74" stop-color="\#a70126"/><stop offset="1" stop-color="\#ed0838"/></linearGradient></defs><g id="symbol" fill="url(\#ruby)">|' ../docs/assets/brand/Adria-Mark.svg | rsvg-convert -w 768 -o "$(TARGET)/ruby.png"
	cd "$(ROOT)" && ./scripts/bloodshot build adria

lint: build
	cd "$(ROOT)" && ./target/adria --lint --shutter-samples 2 --shutter-deg 55
	bloodshot qa --audio "$(TARGET)/adria.wav"

preview: build
	cd "$(ROOT)" && ./target/adria --stills target/check --at f74,f152,f293,f413,f503,f568,f634,f725,f788,f858,f899,f960,f1050,f1120,f1200,f1358,f1490,f1615,f1668,f1730,f1810,f1880,f2010,f2070,f2170

render: build
	cd "$(ROOT)" && ./target/adria --render target/Adria.mp4 --crf 12 --shutter-samples 2 --shutter-deg 55
	cp "$(TARGET)/Adria.mp4" .
