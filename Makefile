.PHONY: dev build deploy install

install:
	cd packages/frontend && npm install --legacy-peer-deps

dev:
	cd packages/frontend && npm run dev

build:
	cd packages/frontend && npm run build

contract-check:
	cd packages/contract && cargo stylus check

deploy:
	cd packages/contract && bash deploy.sh
