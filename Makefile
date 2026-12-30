.PHONY: lint format format-check test

lint:
	oml src templates test

format:
	pnpm exec oxfmt

format-check:
	pnpm exec oxfmt --check

test:
	pnpm test
