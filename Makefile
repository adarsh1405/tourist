# Puri Tours - local development and release checks
.PHONY: help setup install dev build start lint typecheck test test-e2e browsers validate-data prices pricing-report verify clean check-npm check-deps
.DEFAULT_GOAL := help

help:
	@echo "Puri Tours | Odisha, at heart"
	@echo ""
	@echo "  make setup          Install locked dependencies and start development"
	@echo "  make install        Install dependencies with npm ci"
	@echo "  make dev            Start development server"
	@echo "  make build          Build production site"
	@echo "  make start          Serve the production build"
	@echo "  make validate-data  Check catalog, rates, references and local images"
	@echo "  make prices         Regenerate selling rates after editing ground costs"
	@echo "  make pricing-report Show estimated costs, contribution and margin by trip"
	@echo "  make lint           Run ESLint"
	@echo "  make typecheck      Generate route types and check TypeScript"
	@echo "  make test           Run pricing, draft and catalog tests"
	@echo "  make browsers       Install Chromium for browser tests (one-time)"
	@echo "  make test-e2e       Test production build on desktop and mobile"
	@echo "  make verify         Validate data, lint, types, unit tests and build"
	@echo "  make clean          Remove generated build/test output; keep lockfile"
	@echo ""
	@echo "Routes: / /plan /saved /gallery /tour-package/<id>"
	@echo "Content: src/data/travel-catalog.json and src/data/pricing-config.json"
	@echo "Operator cost assumptions: config/ground-costs.json (not browser data)"
	@echo "Release: make verify && make test-e2e"

check-npm:
	@command -v npm >/dev/null 2>&1 || { echo "Install Node.js 22+ and npm from https://nodejs.org"; exit 1; }

check-deps: check-npm
	@test -d node_modules || { echo "Dependencies missing. Run make install first."; exit 1; }

install: check-npm
	npm ci

setup: install
	npm run dev

dev: check-deps
	npm run dev

build: check-deps
	npm run build

start: check-deps
	npm run start

lint: check-deps
	npm run lint

typecheck: check-deps
	npm run typecheck

test: check-deps
	npm test

validate-data: check-deps
	npm run validate-data

prices: check-deps
	npm run prices:sync

pricing-report: check-deps
	npm run prices:report

browsers: check-deps
	npx playwright install chromium

test-e2e: check-deps
	@test -f .next/BUILD_ID || { echo "Production build missing. Run make build first."; exit 1; }
	npm run test:e2e

verify: check-deps
	npm run verify

clean:
	rm -rf .next test-results playwright-report
